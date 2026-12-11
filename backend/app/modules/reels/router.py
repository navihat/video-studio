from fastapi import APIRouter, status

from app.modules.reels import service
from app.modules.reels.schemas import ReelJob, ReelRequest

router = APIRouter(prefix="/api/reels", tags=["reels"])


@router.post("", response_model=ReelJob, status_code=status.HTTP_202_ACCEPTED)
def create_reel(body: ReelRequest) -> dict:
    return service.submit(body.audio_id, body.title)


@router.get("/{job_id}", response_model=ReelJob)
def get_reel(job_id: str) -> dict:
    return service.get(job_id)
