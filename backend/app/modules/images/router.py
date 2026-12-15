from typing import Annotated, BinaryIO

from fastapi import APIRouter, File, Form, UploadFile, status

from app.core import config
from app.modules.images import service
from app.modules.images.schemas import ImageJob

router = APIRouter(prefix="/api/images", tags=["images"])


Size = Annotated[str, Form(pattern=r"^\d{3,4}x\d{3,4}$")]
Seed = Annotated[int | None, Form(ge=0, le=2**31 - 1)]
Refs = Annotated[list[UploadFile] | None, File()]


def _uploads(refs: list[UploadFile] | None) -> list[tuple[str, BinaryIO]]:
    return [(f.filename or "", f.file) for f in refs or [] if f.size]


@router.post("", response_model=ImageJob, status_code=status.HTTP_202_ACCEPTED)
def create_image(
    prompt: Annotated[str, Form()],
    system_prompt: Annotated[str, Form()] = "",
    size: Size = "768x768",
    seed: Seed = None,
    refs: Refs = None,
) -> dict:
    return service.submit_batch([prompt], system_prompt, size, seed, _uploads(refs))[0]


@router.post("/batches", response_model=list[ImageJob], status_code=status.HTTP_202_ACCEPTED)
def create_image_batch(
    prompts: Annotated[list[str], Form()],
    system_prompt: Annotated[str, Form()] = "",
    size: Size = "768x768",
    seed: Seed = None,
    refs: Refs = None,
) -> list[dict]:
    return service.submit_batch(prompts, system_prompt, size, seed, _uploads(refs))


@router.post("/upscales", response_model=ImageJob, status_code=status.HTTP_202_ACCEPTED)
def create_upscale(source: Annotated[str, Form()]) -> dict:
    return service.submit_upscale(source)


@router.post("/erasures", response_model=ImageJob, status_code=status.HTTP_202_ACCEPTED)
def create_erasure(source: Annotated[str, Form()], mask: Annotated[UploadFile, File()]) -> dict:
    return service.submit_erase(source, mask.file)


@router.post("/inpaints", response_model=ImageJob, status_code=status.HTTP_202_ACCEPTED)
def create_inpaint(
    source: Annotated[str, Form()],
    prompt: Annotated[str, Form()],
    mask: Annotated[UploadFile, File()],
    system_prompt: Annotated[str, Form()] = "",
    seed: Seed = None,
) -> dict:
    return service.submit_inpaint(source, prompt, system_prompt, seed, mask.file)


@router.get("/{job_id}", response_model=ImageJob)
def get_image(job_id: str) -> dict:
    return service.get(job_id)


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def cancel_image(job_id: str) -> None:
    service.cancel(job_id)
