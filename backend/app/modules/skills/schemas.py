from pydantic import BaseModel


class SkillSummary(BaseModel):
    id: str
    name: str
    description: str
    size_bytes: int
    uploaded_at: str
