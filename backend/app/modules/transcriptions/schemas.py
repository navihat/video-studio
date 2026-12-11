from typing import Literal

from pydantic import BaseModel


class Word(BaseModel):
    start_s: float
    end_s: float
    text: str


class TranscriptSegment(BaseModel):
    start_s: float
    end_s: float
    text: str
    words: list[Word]


class TranscriptionResult(BaseModel):
    language: str
    language_probability: float
    duration_s: float
    elapsed_s: float
    device: Literal["cuda", "cpu"]
    text: str
    segments: list[TranscriptSegment]


class TranscriptionJob(BaseModel):
    id: str
    status: Literal["queued", "running", "done", "failed"]
    done: int  # milliseconds of audio processed
    total: int  # milliseconds of audio in total (1 until the file has been opened)
    result: TranscriptionResult | None = None
    error: str | None = None
