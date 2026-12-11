from fastapi import APIRouter, status

from app.modules.narrations import service
from app.modules.narrations.schemas import NarrationJob, NarrationRequest

router = APIRouter(prefix="/api/narrations", tags=["narrations"])


@router.post("", response_model=NarrationJob, status_code=status.HTTP_202_ACCEPTED)
def create_narration(body: NarrationRequest) -> dict:
    return service.submit([line.model_dump() for line in body.lines], body.pause_s)


@router.get("/{job_id}", response_model=NarrationJob)
def get_narration(job_id: str) -> dict:
    return service.get(job_id)
