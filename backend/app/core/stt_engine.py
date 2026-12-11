"""faster-whisper speech-to-text. The model loads on first use (about 1.6 GB download, ~1.5 GB VRAM):
GPU when it works, CPU otherwise. Shared by every feature that needs a transcript."""

import ctypes
import importlib.util
import logging
import threading
from collections.abc import Callable
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel

log = logging.getLogger(__name__)

MODEL = "large-v3-turbo"


def _preload_cuda_libs() -> None:
    """The pip nvidia-* wheels are not on the loader path, so load them by absolute path."""
    for package, libs in (("nvidia.cublas", ("libcublasLt.so.12", "libcublas.so.12")), ("nvidia.cudnn", ("libcudnn.so.9",))):
        spec = importlib.util.find_spec(package)
        if spec is None or not spec.submodule_search_locations:
            continue
        for lib in libs:
            path = Path(spec.submodule_search_locations[0]) / "lib" / lib
            if path.exists():
                ctypes.CDLL(str(path), mode=ctypes.RTLD_GLOBAL)


class SttEngine:
    def __init__(self) -> None:
        self._model: WhisperModel | None = None
        self.device = ""
        # Serializes loading and inference: one model, one job at a time.
        self._lock = threading.Lock()

    def _load(self) -> None:
        _preload_cuda_libs()
        try:
            model = WhisperModel(MODEL, device="cuda", compute_type="int8_float16")
            # Run once now: missing CUDA libraries only fail at the first real call.
            list(model.transcribe(np.zeros(16000, dtype=np.float32))[0])
            self.device = "cuda"
        except Exception:
            log.warning("GPU not usable for speech-to-text, falling back to CPU", exc_info=True)
            model = WhisperModel(MODEL, device="cpu", compute_type="int8")
            self.device = "cpu"
        self._model = model

    def transcribe(
        self,
        path: Path,
        language: str | None,
        on_start: Callable[[float], None],
        on_progress: Callable[[float], None],
    ) -> dict:
        """language None = auto-detect. on_start gets the duration, on_progress the seconds done."""
        with self._lock:
            if self._model is None:
                self._load()
            segments, info = self._model.transcribe(
                str(path),
                language=language,
                word_timestamps=True,
                vad_filter=True,
                beam_size=5,
                condition_on_previous_text=False,  # avoids repetition loops on long audio
            )
            on_start(info.duration)
            out = []
            for seg in segments:
                out.append(
                    {
                        "start_s": round(seg.start, 2),
                        "end_s": round(seg.end, 2),
                        "text": seg.text.strip(),
                        "words": [
                            {"start_s": round(float(w.start), 2), "end_s": round(float(w.end), 2), "text": w.word.strip()}
                            for w in seg.words or []
                        ],
                    }
                )
                on_progress(seg.end)
        return {
            "language": info.language,
            "language_probability": round(info.language_probability, 3),
            "duration_s": round(info.duration, 2),
            "device": self.device,
            "segments": out,
        }


stt_engine = SttEngine()
