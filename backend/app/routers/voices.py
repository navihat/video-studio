from typing import Annotated

from fastapi import APIRouter, File, Form, HTTPException, Response, UploadFile, status

from app import config
from app.schemas import CustomVoice, VoiceList
from app.services.tts_engine import CUSTOM_PREFIX, VoiceNotFound, engine

router = APIRouter(prefix="/api/voices", tags=["voices"])


@router.get("", response_model=VoiceList)
def list_voices() -> dict:
    return engine.list_voices()


@router.post("/clone", response_model=CustomVoice, status_code=status.HTTP_201_CREATED)
def clone_voice(
    name: Annotated[str, Form(min_length=1, max_length=60)],
    consent: Annotated[bool, Form()],
    file: Annotated[UploadFile, File()],
) -> dict:
    if not consent:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Bạn cần xác nhận đây là giọng của bạn hoặc bạn đã được chủ giọng đồng ý.",
        )
    data = file.file.read(config.MAX_UPLOAD_BYTES + 1)
    if len(data) > config.MAX_UPLOAD_BYTES:
        raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, "File quá lớn (tối đa 20MB).")
    return engine.add_custom_voice(name.strip(), data)


@router.delete("/{voice_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_voice(voice_id: str) -> Response:
    if not voice_id.startswith(CUSTOM_PREFIX):
        raise VoiceNotFound("Chỉ xóa được giọng do bạn nhân bản.")
    engine.delete_custom_voice(voice_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
