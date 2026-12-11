from fastapi import APIRouter

from app.schemas import Health
from app.services.tts_engine import engine

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=Health)
def health() -> Health:
    return Health(status="ok", model_loaded=engine.loaded)
