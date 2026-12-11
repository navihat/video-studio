"""Thin wrapper around VieNeu-TTS: one model instance, serialized access.

Feature modules (tts, voices) share this engine; they own their own business rules.
"""

import threading
from pathlib import Path

import numpy as np
from vieneu import Vieneu


class TtsEngine:
    def __init__(self) -> None:
        self._tts: Vieneu | None = None
        # The model is not safe to call from several threads at once.
        self._lock = threading.Lock()

    @property
    def loaded(self) -> bool:
        return self._tts is not None

    @property
    def sample_rate(self) -> int:
        return self._tts.sample_rate

    def load(self) -> None:
        self._tts = Vieneu()

    def preset_voices(self) -> list[tuple[str, str]]:
        """(label, voice_id) pairs."""
        return self._tts.list_preset_voices()

    def infer(self, text: str, voice_id: str) -> np.ndarray:
        with self._lock:
            return self._tts.infer(text, voice=voice_id)

    def save(self, audio: np.ndarray, path: Path) -> None:
        self._tts.save(audio, path)

    def add_voice(self, voice_id: str, wav_path: Path) -> None:
        with self._lock:
            self._tts.add_voice(voice_id, wav_path)

    def remove_voice(self, voice_id: str) -> None:
        with self._lock:
            self._tts.remove_voice(voice_id)


engine = TtsEngine()
