from fastapi import APIRouter

from app.core.engine import engine
from app.modules.health.schemas import Health

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=Health)
def health() -> Health:
    return Health(status="ok", model_loaded=engine.loaded)
