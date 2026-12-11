from pydantic import BaseModel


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
