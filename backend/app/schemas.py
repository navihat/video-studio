from typing import Annotated

from pydantic import BaseModel, StringConstraints

from app import config


class PresetVoice(BaseModel):
    id: str
    name: str
    details: str


class CustomVoice(BaseModel):
    id: str
    name: str
    created_at: str


class VoiceList(BaseModel):
    preset: list[PresetVoice]
    custom: list[CustomVoice]


class TtsRequest(BaseModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=config.MAX_TEXT_CHARS)]
    voice: str


class TtsResponse(BaseModel):
    id: str
    url: str
    duration_s: float
    elapsed_s: float


class Health(BaseModel):
    status: str
    model_loaded: bool
