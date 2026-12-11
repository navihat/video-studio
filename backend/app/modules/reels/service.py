import json
import logging
import time

from app.core import config
from app.core.errors import NotFound
from app.core.jobs import JobStore
from app.modules.reels import render

log = logging.getLogger(__name__)

store = JobStore("reel")


def submit(audio_id: str, title: str) -> dict:
    wav = config.OUTPUT_DIR / f"{audio_id}.wav"
    meta = config.NARRATIONS_DIR / f"{audio_id}.json"
    if not wav.exists() or not meta.exists():
        raise NotFound("Không tìm thấy audio này. Hãy tạo audio ở trang Bài giảng & hội thoại rồi bấm 'Tạo video reel'.")
    segments = json.loads(meta.read_text(encoding="utf-8"))["segments"]

    job = store.create(total=1)
    store.start(job["id"], _run, wav, segments, title)
    return job


def get(job_id: str) -> dict:
    return store.get(job_id)


def _run(job_id: str, wav, segments: list[dict], title: str) -> None:
    started = time.perf_counter()
    store.update(job_id, status="running")
    out = config.OUTPUT_DIR / f"{job_id}.mp4"
    try:
        duration = render.render(
            wav,
            segments,
            title,
            out,
            on_start=lambda frames: store.update(job_id, total=frames),
            on_progress=lambda frame: store.update(job_id, done=frame),
        )
        store.update(
            job_id,
            status="done",
            done=store.get(job_id)["total"],
            result={
                "url": f"/media/output/{job_id}.mp4",
                "duration_s": round(duration, 2),
                "elapsed_s": round(time.perf_counter() - started, 2),
            },
        )
    except Exception:
        log.exception("Reel %s failed", job_id)
        out.unlink(missing_ok=True)
        store.update(job_id, status="failed", error="Không dựng được video. Hãy thử lại; nếu vẫn lỗi, xem log của máy chủ.")
