"""Wrapper around VieNeu-TTS: loads the model once, manages preset and cloned voices."""

import io
import json
import logging
import threading
import time
import uuid
from datetime import datetime, timezone

import soundfile as sf
from vieneu import Vieneu

from app import config

log = logging.getLogger(__name__)

# Cloned voices are registered in the engine under "user:<id>" so they can never
# collide with a preset name.
CUSTOM_PREFIX = "user:"


class VoiceError(Exception):
    """The request is valid but cannot be processed (bad audio, empty text...)."""


class VoiceNotFound(Exception):
    pass


def _parse_preset(label: str, voice_id: str) -> dict:
    """Turn '⭐ Hải Đăng — Nam · Bắc · Phong cách tự nhiên (Hải Đăng)' into structured data."""
    details = ""
    if " — " in label:
        details = label.split(" — ", 1)[1]
        suffix = f" ({voice_id})"
        if details.endswith(suffix):
            details = details[: -len(suffix)]
    return {"id": voice_id, "name": voice_id, "details": details}


class TtsService:
    def __init__(self) -> None:
        self._tts: Vieneu | None = None
        self._presets: list[dict] = []
        self._custom: dict[str, dict] = {}
        # The engine is not safe to call from several threads at once.
        self._lock = threading.Lock()

    @property
    def loaded(self) -> bool:
        return self._tts is not None

    def load(self) -> None:
        self._tts = Vieneu()
        self._presets = [_parse_preset(label, vid) for label, vid in self._tts.list_preset_voices()]
        for meta_path in sorted(config.VOICES_DIR.glob("*.json")):
            try:
                meta = json.loads(meta_path.read_text(encoding="utf-8"))
                wav_path = meta_path.with_suffix(".wav")
                self._tts.add_voice(meta["id"], wav_path)
                self._custom[meta["id"]] = meta
            except Exception:
                log.exception("Skipping cloned voice %s", meta_path.name)

    def list_voices(self) -> dict:
        custom = sorted(self._custom.values(), key=lambda v: v["created_at"], reverse=True)
        return {"preset": self._presets, "custom": custom}

    def _is_known(self, voice_id: str) -> bool:
        return voice_id in self._custom or any(p["id"] == voice_id for p in self._presets)

    def synthesize(self, text: str, voice_id: str) -> dict:
        if not self._is_known(voice_id):
            raise VoiceNotFound(f"Không tìm thấy giọng '{voice_id}'.")
        started = time.perf_counter()
        with self._lock:
            audio = self._tts.infer(text, voice=voice_id)
        elapsed = time.perf_counter() - started
        if audio.size == 0:
            raise VoiceError("Văn bản không có nội dung đọc được. Hãy nhập chữ hoặc số.")
        file_id = uuid.uuid4().hex
        self._tts.save(audio, config.OUTPUT_DIR / f"{file_id}.wav")
        return {
            "id": file_id,
            "url": f"/media/output/{file_id}.wav",
            "duration_s": round(audio.size / self._tts.sample_rate, 2),
            "elapsed_s": round(elapsed, 2),
        }

    def add_custom_voice(self, name: str, data: bytes) -> dict:
        try:
            wav, sample_rate = sf.read(io.BytesIO(data), dtype="float32")
        except Exception as exc:
            raise VoiceError("Không đọc được file âm thanh. Hãy dùng file WAV, FLAC, OGG hoặc MP3.") from exc
        if wav.ndim > 1:
            wav = wav.mean(axis=1)
        if len(wav) / sample_rate < config.MIN_REF_SECONDS:
            raise VoiceError(f"File quá ngắn. Hãy thu ít nhất {config.MIN_REF_SECONDS:.0f} giây, tốt nhất 3–8 giây.")

        voice_id = CUSTOM_PREFIX + uuid.uuid4().hex[:12]
        stem = voice_id.removeprefix(CUSTOM_PREFIX)
        wav_path = config.VOICES_DIR / f"{stem}.wav"
        sf.write(wav_path, wav, sample_rate)
        try:
            with self._lock:
                self._tts.add_voice(voice_id, wav_path)
        except Exception as exc:
            wav_path.unlink(missing_ok=True)
            log.exception("Voice enrollment failed")
            raise VoiceError("Không nhân bản được giọng từ file này. Hãy thử thu lại cho rõ hơn.") from exc

        meta = {
            "id": voice_id,
            "name": name,
            "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        }
        wav_path.with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
        self._custom[voice_id] = meta
        return meta

    def delete_custom_voice(self, voice_id: str) -> None:
        if voice_id not in self._custom:
            raise VoiceNotFound(f"Không tìm thấy giọng '{voice_id}'.")
        with self._lock:
            self._tts.remove_voice(voice_id)
        del self._custom[voice_id]
        stem = voice_id.removeprefix(CUSTOM_PREFIX)
        for suffix in (".wav", ".json"):
            (config.VOICES_DIR / f"{stem}{suffix}").unlink(missing_ok=True)


engine = TtsService()
