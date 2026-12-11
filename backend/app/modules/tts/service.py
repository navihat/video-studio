import time
import uuid

from app.core import config
from app.core.engine import engine
from app.core.errors import InvalidInput, NotFound
from app.modules.voices.service import voices


def synthesize(text: str, voice_id: str) -> dict:
    if not voices.exists(voice_id):
        raise NotFound(f"Không tìm thấy giọng '{voice_id}'.")
    started = time.perf_counter()
    audio = engine.infer(text, voice_id)
    elapsed = time.perf_counter() - started
    if audio.size == 0:
        raise InvalidInput("Văn bản không có nội dung đọc được. Hãy nhập chữ hoặc số.")
    file_id = uuid.uuid4().hex
    engine.save(audio, config.OUTPUT_DIR / f"{file_id}.wav")
    return {
        "id": file_id,
        "url": f"/media/output/{file_id}.wav",
        "duration_s": round(audio.size / engine.sample_rate, 2),
        "elapsed_s": round(elapsed, 2),
    }
