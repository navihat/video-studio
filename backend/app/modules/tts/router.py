from fastapi import APIRouter

from app.modules.tts import service
from app.modules.tts.schemas import TtsRequest, TtsResponse

router = APIRouter(prefix="/api/tts", tags=["tts"])


@router.post("", response_model=TtsResponse)
def synthesize(body: TtsRequest) -> TtsResponse:
    return TtsResponse(**service.synthesize(body.text, body.voice))
