from fastapi import APIRouter

from app.schemas import TtsRequest, TtsResponse
from app.services.tts_engine import engine

router = APIRouter(prefix="/api/tts", tags=["tts"])


@router.post("", response_model=TtsResponse)
def synthesize(body: TtsRequest) -> TtsResponse:
    return TtsResponse(**engine.synthesize(body.text, body.voice))
