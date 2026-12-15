from fastapi import APIRouter, status

from app.modules.projects import service
from app.modules.projects.schemas import (
    Manifest,
    DirectionUpdate,
    NarrationAttach,
    ProjectCreate,
    ProjectSummary,
    ProjectUpdate,
    StoryboardUpdate,
)

router = APIRouter(prefix="/api/projects", tags=["projects"])


@router.post("", response_model=Manifest, status_code=status.HTTP_201_CREATED)
def create_project(body: ProjectCreate) -> dict:
    return service.create(body.title, body.kind)


@router.get("", response_model=list[ProjectSummary])
def list_projects() -> list[dict]:
    return service.list_all()


@router.get("/{project_id}", response_model=Manifest)
def get_project(project_id: str) -> dict:
    return service.get(project_id)


@router.patch("/{project_id}", response_model=Manifest)
def update_project(project_id: str, body: ProjectUpdate) -> dict:
    return service.update(project_id, body.model_dump(exclude_unset=True))


@router.put("/{project_id}/storyboard", response_model=Manifest)
def save_storyboard(project_id: str, body: StoryboardUpdate) -> dict:
    return service.save_storyboard(
        project_id, body.images.model_dump(), [scene.model_dump() for scene in body.scenes]
    )


@router.put("/{project_id}/direction", response_model=Manifest)
def save_direction(project_id: str, body: DirectionUpdate) -> dict:
    return service.save_direction(project_id, [c.model_dump() for c in body.cast], [s.model_dump() for s in body.scenes])


@router.put("/{project_id}/narration", response_model=Manifest)
def attach_narration(project_id: str, body: NarrationAttach) -> dict:
    return service.attach_narration(project_id, body.audio_id)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: str) -> None:
    service.delete(project_id)
