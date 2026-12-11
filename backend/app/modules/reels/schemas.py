from typing import Annotated, Literal

from pydantic import BaseModel, StringConstraints


class ReelRequest(BaseModel):
    audio_id: Annotated[str, StringConstraints(pattern=r"^[0-9a-f]{32}$")]
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]


class ReelResult(BaseModel):
    url: str
    duration_s: float
    elapsed_s: float


class ReelJob(BaseModel):
    id: str
    status: Literal["queued", "running", "done", "failed"]
    done: int
    total: int
    result: ReelResult | None = None
    error: str | None = None
