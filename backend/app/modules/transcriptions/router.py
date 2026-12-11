from typing import Annotated

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status

from app.core import config
from app.modules.transcriptions import service
from app.modules.transcriptions.schemas import TranscriptionJob

router = APIRouter(prefix="/api/transcriptions", tags=["transcriptions"])


@router.post("", response_model=TranscriptionJob, status_code=status.HTTP_202_ACCEPTED)
def create_transcription(
    file: Annotated[UploadFile, File()],
    language: Annotated[str, Form(pattern=r"^([a-z]{2,3})?$")] = "",
) -> dict:
    if file.size is not None and file.size > config.MAX_TRANSCRIBE_BYTES:
        raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, "File quá lớn (tối đa 500MB). Hãy cắt ngắn hoặc nén file.")
    return service.submit(file.file, file.filename or "", language or None)


@router.get("/{job_id}", response_model=TranscriptionJob)
def get_transcription(job_id: str) -> dict:
    return service.get(job_id)
