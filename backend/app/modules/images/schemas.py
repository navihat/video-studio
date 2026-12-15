from typing import Literal

from pydantic import BaseModel


class ImageResult(BaseModel):
    url: str
    width: int
    height: int
    seed: int | None = None  # upscaling has none
    ref_count: int = 0
    elapsed_s: float
    encode_s: float | None = None  # reading the prompt; None when the engine did not report it
    sample_s: float | None = None
    decode_s: float | None = None


class ImageJob(BaseModel):
    id: str
    status: Literal["queued", "running", "done", "failed", "cancelled"]
    done: int  # denoising steps finished
    total: int
    result: ImageResult | None = None
    error: str | None = None
