from typing import Annotated

from pydantic import BaseModel, StringConstraints

from app.core import config


class TtsRequest(BaseModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=config.MAX_TEXT_CHARS)]
    voice: str


class TtsResponse(BaseModel):
    id: str
    url: str
    duration_s: float
    elapsed_s: float
