from typing import Annotated

from fastapi import APIRouter, File, UploadFile, status

from app.core import config
from app.modules.skills import service
from app.modules.skills.schemas import SkillSummary

router = APIRouter(prefix="/api/skills", tags=["skills"])


@router.post("", response_model=SkillSummary, status_code=status.HTTP_201_CREATED)
def upload_skill(file: Annotated[UploadFile, File()]) -> dict:
    # One byte over the limit is enough to know it is too large, without reading the rest.
    return service.upload(file.file.read(config.MAX_SKILL_BYTES + 1))


@router.get("", response_model=list[SkillSummary])
def list_skills() -> list[dict]:
    return service.list_all()


@router.get("/{skill_id}", response_model=SkillSummary)
def get_skill(skill_id: str) -> dict:
    return service.get(skill_id)


@router.delete("/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_skill(skill_id: str) -> None:
    service.delete(skill_id)
