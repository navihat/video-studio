from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from app.core import config

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=config.MAX_TEXT_CHARS)]


class NarrationLine(BaseModel):
    voice: str
    text: Text


class NarrationRequest(BaseModel):
    lines: Annotated[list[NarrationLine], Field(min_length=1, max_length=config.MAX_NARRATION_LINES)]
    pause_s: Annotated[float, Field(ge=0, le=3)] = 0.5


class Segment(BaseModel):
    index: int
    voice: str
    start_s: float
    end_s: float


class NarrationResult(BaseModel):
    audio_id: str
    url: str
    duration_s: float
    elapsed_s: float
    segments: list[Segment]


class NarrationJob(BaseModel):
    id: str
    status: Literal["queued", "running", "done", "failed"]
    done: int
    total: int
    result: NarrationResult | None = None
    error: str | None = None
