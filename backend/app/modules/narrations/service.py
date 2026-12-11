"""Multi-line narration (lecture, audiobook, conversation) rendered as one audio file.

Runs in a background thread because a long script takes about as long as the audio itself.
"""

import json
import logging
import time
import uuid

import numpy as np

from app.core import config
from app.core.engine import engine
from app.core.errors import AppError, InvalidInput, NotFound
from app.core.jobs import JobStore
from app.modules.voices.service import voices

log = logging.getLogger(__name__)

store = JobStore("narration")


def submit(lines: list[dict], pause_s: float) -> dict:
    for line in lines:
        if not voices.exists(line["voice"]):
            raise NotFound(f"Không tìm thấy giọng '{line['voice']}'.")
    if sum(len(line["text"]) for line in lines) > config.MAX_NARRATION_CHARS:
        limit = f"{config.MAX_NARRATION_CHARS:,}".replace(",", ".")
        raise InvalidInput(f"Kịch bản quá dài. Tối đa {limit} ký tự, hãy chia thành nhiều phần.")

    job = store.create(total=len(lines))
    store.start(job["id"], _run, lines, pause_s)
    return job


def get(job_id: str) -> dict:
    return store.get(job_id)


def _run(job_id: str, lines: list[dict], pause_s: float) -> None:
    started = time.perf_counter()
    current = 0
    store.update(job_id, status="running")
    try:
        rate = engine.sample_rate
        parts: list[np.ndarray] = []
        segments: list[dict] = []
        cursor = 0  # samples written so far
        for current, line in enumerate(lines):
            audio = engine.infer(line["text"], line["voice"])
            if audio.size == 0:
                raise InvalidInput(f"Đoạn {current + 1} không có nội dung đọc được. Hãy nhập chữ hoặc số.")
            start = cursor
            parts.append(audio)
            cursor += audio.size
            segments.append(
                {
                    "index": current,
                    "voice": line["voice"],
                    "voice_name": voices.name_of(line["voice"]),
                    "text": line["text"],
                    "start_s": round(start / rate, 2),
                    "end_s": round(cursor / rate, 2),
                }
            )
            if current < len(lines) - 1:
                gap = np.zeros(int(pause_s * rate), dtype=audio.dtype)
                parts.append(gap)
                cursor += gap.size
            store.update(job_id, done=current + 1)

        file_id = uuid.uuid4().hex
        engine.save(np.concatenate(parts), config.OUTPUT_DIR / f"{file_id}.wav")
        (config.NARRATIONS_DIR / f"{file_id}.json").write_text(
            json.dumps({"segments": segments}, ensure_ascii=False), encoding="utf-8"
        )
        result = {
            "audio_id": file_id,
            "url": f"/media/output/{file_id}.wav",
            "duration_s": round(cursor / rate, 2),
            "elapsed_s": round(time.perf_counter() - started, 2),
            "segments": segments,
        }
        store.update(job_id, status="done", result=result)
    except AppError as exc:
        store.update(job_id, status="failed", error=str(exc))
    except Exception:
        log.exception("Narration %s failed at line %d", job_id, current + 1)
        store.update(job_id, status="failed", error=f"Không tạo được audio ở đoạn {current + 1}. Hãy thử lại hoặc rút ngắn đoạn đó.")
