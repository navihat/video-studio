"""Speech-to-text for uploaded audio or video, run as a background job."""

import logging
import shutil
import time
import uuid
from pathlib import Path
from typing import BinaryIO

import av

from app.core import config
from app.core.errors import InvalidInput
from app.core.jobs import JobStore
from app.core.stt_engine import stt_engine

log = logging.getLogger(__name__)

store = JobStore("transcription")


def _check_has_audio(path: Path) -> None:
    try:
        with av.open(str(path)) as container:
            has_audio = bool(container.streams.audio)
    except av.error.FFmpegError as exc:
        raise InvalidInput("Không đọc được file này. Hãy dùng file âm thanh hoặc video (MP3, WAV, M4A, MP4, MKV…).") from exc
    if not has_audio:
        raise InvalidInput("File không có âm thanh để chép lời.")


def submit(upload: BinaryIO, filename: str, language: str | None) -> dict:
    path = config.UPLOADS_DIR / f"{uuid.uuid4().hex}{Path(filename).suffix[:10]}"
    with path.open("wb") as out:
        shutil.copyfileobj(upload, out)
    try:
        _check_has_audio(path)
    except InvalidInput:
        path.unlink(missing_ok=True)
        raise

    job = store.create(total=1)
    store.start(job["id"], _run, path, language)
    return job


def get(job_id: str) -> dict:
    return store.get(job_id)


def _run(job_id: str, path: Path, language: str | None) -> None:
    started = time.perf_counter()
    store.update(job_id, status="running")
    total = 1

    def on_start(duration_s: float) -> None:
        nonlocal total
        total = max(1, int(duration_s * 1000))
        store.update(job_id, total=total)

    try:
        result = stt_engine.transcribe(
            path, language, on_start, lambda end_s: store.update(job_id, done=min(total, int(end_s * 1000)))
        )
        result["text"] = " ".join(s["text"] for s in result["segments"])
        result["elapsed_s"] = round(time.perf_counter() - started, 2)
        store.update(job_id, status="done", done=total, result=result)
    except Exception:
        log.exception("Transcription %s failed", job_id)
        store.update(job_id, status="failed", error="Không chép lời được file này. Hãy kiểm tra ngôn ngữ đã chọn và thử lại.")
    finally:
        path.unlink(missing_ok=True)
