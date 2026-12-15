"""Image generation, upscaling, erasing and inpainting, run as background jobs."""

import logging
import random
import re
import shutil
import uuid
from collections.abc import Callable
from pathlib import Path
from typing import BinaryIO

from PIL import Image, ImageFilter, ImageOps, UnidentifiedImageError

from app.core import config, image_engine
from app.core.errors import InvalidInput, NotFound
from app.core.jobs import JobStore

log = logging.getLogger(__name__)

SIZES = {"512x512", "768x768", "576x1024", "1024x576", "1024x1024"}

# One worker: the GPU can hold one generation at a time.
# Marking the area in the reference and asking for its removal erases far better than masked
# sampling, which tends to leave a blank patch.
ERASE_PROMPT = (
    "Remove the magenta shape and everything under it. Fill that area with the surrounding background. No new objects."
)

# Keeps more jobs than a full batch, so waiting scenes are never evicted.
store = JobStore("image", max_kept=4 * config.MAX_SCENES)


def _save_ref(name: str, upload: BinaryIO) -> Path:
    upload.seek(0, 2)
    if upload.tell() > config.MAX_REF_BYTES:
        raise InvalidInput(f"Ảnh mẫu {name} quá lớn (tối đa 20MB). Hãy thu nhỏ ảnh.")
    upload.seek(0)
    try:
        image = ImageOps.exif_transpose(Image.open(upload)).convert("RGBA")
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError) as exc:
        raise InvalidInput(f"Không đọc được ảnh mẫu {name}. Hãy dùng file PNG, JPG hoặc WEBP.") from exc
    image.thumbnail((config.MAX_REF_SIDE, config.MAX_REF_SIDE))
    # Transparent pixels would turn black; characters are usually cut out on transparency.
    flat = Image.new("RGB", image.size, "white")
    flat.paste(image, mask=image)
    path = config.UPLOADS_DIR / f"{uuid.uuid4().hex}.png"
    flat.save(path)
    return path


def submit_batch(
    prompts: list[str], system_prompt: str, size: str, seed: int | None, refs: list[tuple[str, BinaryIO]]
) -> list[dict]:
    """One job per prompt; the system prompt and reference images apply to all of them."""
    prompts = [prompt.strip() for prompt in prompts]
    system_prompt = system_prompt.strip()
    if not prompts or not all(prompts):
        raise InvalidInput("Hãy nhập mô tả ảnh.")
    if len(prompts) > config.MAX_SCENES:
        raise InvalidInput(f"Tối đa {config.MAX_SCENES} ảnh một lần. Hãy chia nhỏ kịch bản.")
    if max(map(len, prompts)) > config.MAX_PROMPT_CHARS:
        raise InvalidInput(f"Mô tả quá dài (tối đa {config.MAX_PROMPT_CHARS} ký tự). Hãy rút gọn.")
    if len(system_prompt) > config.MAX_SYSTEM_PROMPT_CHARS:
        raise InvalidInput(f"System prompt quá dài (tối đa {config.MAX_SYSTEM_PROMPT_CHARS} ký tự). Hãy rút gọn.")
    if size not in SIZES:
        raise InvalidInput(f"Cỡ ảnh không hỗ trợ. Hãy chọn một trong: {', '.join(sorted(SIZES))}.")
    if len(refs) > config.MAX_REF_IMAGES:
        raise InvalidInput(f"Tối đa {config.MAX_REF_IMAGES} ảnh mẫu.")
    image_engine.check_installed()

    width, height = map(int, size.split("x"))
    paths: list[Path] = []
    jobs = []
    try:
        for name, upload in refs:
            paths.append(_save_ref(name, upload))
        for prompt in prompts:
            job = store.create(total=image_engine.STEPS)
            # Each job deletes its own files, so each gets its own copy of the references.
            copies = [Path(shutil.copyfile(p, config.UPLOADS_DIR / f"{uuid.uuid4().hex}.png")) for p in paths]
            full_prompt = f"{system_prompt}\n\n{prompt}" if system_prompt else prompt
            job_seed = random.randrange(2**31) if seed is None else seed
            store.start(job["id"], _run, copies, _generate(job["id"], full_prompt, width, height, job_seed, copies))
            jobs.append(job)
    finally:
        for path in paths:
            path.unlink(missing_ok=True)
    return jobs


def _source(url: str) -> Path:
    """The generated image behind a /media/output URL; nothing else on disk is reachable."""
    match = re.fullmatch(r"/media/output/([0-9a-f]{32}\.png)", url)
    if not match or not (path := config.OUTPUT_DIR / match[1]).is_file():
        raise NotFound("Không tìm thấy ảnh gốc. Hãy tạo lại ảnh.")
    with Image.open(path) as image:
        if max(image.size) > config.MAX_EDIT_SIDE:
            raise InvalidInput("Ảnh này đã phóng to rồi. Hãy hoàn tác về bản nhỏ rồi thử lại.")
    return path


def submit_upscale(source: str) -> dict:
    path = _source(source)
    image_engine.check_upscaler()
    job = store.create(total=100)

    def work(out_path: Path) -> dict:
        elapsed = image_engine.upscale(path, out_path, lambda percent: store.update(job["id"], done=percent))
        with Image.open(out_path) as image:
            return {"width": image.width, "height": image.height, "elapsed_s": elapsed}

    store.start(job["id"], _run, [], work)
    return job


def _read_mask(upload: BinaryIO, size: tuple[int, int]) -> Image.Image:
    upload.seek(0, 2)
    if upload.tell() > config.MAX_REF_BYTES:
        raise InvalidInput("Vùng tô quá lớn (tối đa 20MB).")
    upload.seek(0)
    try:
        mask = Image.open(upload).convert("L")
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError) as exc:
        raise InvalidInput("Không đọc được vùng tô. Hãy tô lại.") from exc
    mask = mask.resize(size).point(lambda v: 255 if v > 127 else 0)
    if not mask.getbbox():
        raise InvalidInput("Hãy tô lên vùng cần sửa.")
    return mask


def submit_erase(source: str, mask: BinaryIO) -> dict:
    path = _source(source)
    with Image.open(path) as image:
        painted = _read_mask(mask, image.size)
    image_engine.check_installed()

    # Strokes rarely cover an outline completely, so grow them a little.
    painted = painted.filter(ImageFilter.MaxFilter(2 * max(3, max(painted.size) // 100) + 1))
    job = store.create(total=image_engine.STEPS)
    seed = random.randrange(2**31)
    store.start(job["id"], _run, [], _edit_area(job["id"], ERASE_PROMPT, seed, path, painted, erase=True))
    return job


def submit_inpaint(source: str, prompt: str, system_prompt: str, seed: int | None, mask: BinaryIO) -> dict:
    prompt, system_prompt = prompt.strip(), system_prompt.strip()
    if not prompt:
        raise InvalidInput("Hãy mô tả thứ cần vẽ vào vùng đã tô.")
    if len(prompt) > config.MAX_PROMPT_CHARS or len(system_prompt) > config.MAX_SYSTEM_PROMPT_CHARS:
        raise InvalidInput("Mô tả hoặc system prompt quá dài. Hãy rút gọn.")
    path = _source(source)
    with Image.open(path) as image:
        painted = _read_mask(mask, image.size)
    image_engine.check_installed()

    job = store.create(total=image_engine.STEPS)
    full_prompt = f"{system_prompt}\n\n{prompt}" if system_prompt else prompt
    job_seed = random.randrange(2**31) if seed is None else seed
    store.start(job["id"], _run, [], _edit_area(job["id"], full_prompt, job_seed, path, painted, erase=False))
    return job


def _crop_box(
    bbox: tuple[int, int, int, int], size: tuple[int, int], context: float
) -> tuple[int, int, int, int]:
    """A square around the painted area with room for context, kept inside the image."""
    left, top, right, bottom = bbox
    side = max(256, round(context * max(right - left, bottom - top)))
    width, height = min(side, size[0]), min(side, size[1])
    x = min(max((left + right - width) // 2, 0), size[0] - width)
    y = min(max((top + bottom - height) // 2, 0), size[1] - height)
    return x, y, x + width, y + height


def _edit_area(
    job_id: str, prompt: str, seed: int, source: Path, mask: Image.Image, erase: bool
) -> Callable[[Path], dict]:
    """Works on a crop around the painted area only: in the full picture the model squeezes a new
    subject around what is already there."""

    def work(out_path: Path) -> dict:
        image = Image.open(source).convert("RGB")
        # Erasing needs more surroundings to know what was behind.
        box = _crop_box(mask.getbbox(), image.size, 2.0 if erase else 1.5)
        crop = image.crop(box)
        scale = min(max(max(crop.size), 512), 768) / max(crop.size)
        width, height = (max(16, round(side * scale / 16) * 16) for side in crop.size)

        crop_path, mask_path = (config.UPLOADS_DIR / f"{uuid.uuid4().hex}.png" for _ in range(2))
        try:
            work_image = crop.resize((width, height), Image.LANCZOS)
            work_mask = mask.crop(box).resize((width, height))
            if erase:
                work_image.paste((255, 0, 255), mask=work_mask)
            work_image.save(crop_path)
            work_mask.save(mask_path)
            timings = image_engine.generate(
                prompt, width, height, seed, [crop_path], out_path,
                lambda step: store.update(job_id, done=step), inpaint=None if erase else (crop_path, mask_path),
            )  # fmt: skip
        finally:
            crop_path.unlink(missing_ok=True)
            mask_path.unlink(missing_ok=True)

        # Everything outside the painted area stays exactly as it was; the edge is softened.
        redrawn = image.copy()
        redrawn.paste(Image.open(out_path).convert("RGB").resize(crop.size, Image.LANCZOS), box)
        soft = mask.filter(ImageFilter.GaussianBlur(max(2, max(image.size) // 200)))
        Image.composite(redrawn, image, soft).save(out_path)
        return {"width": image.width, "height": image.height, "seed": seed} | timings

    return work


def cancel(job_id: str) -> None:
    store.cancel(job_id)


def get(job_id: str) -> dict:
    return store.get(job_id)


def _generate(
    job_id: str, prompt: str, width: int, height: int, seed: int, refs: list[Path]
) -> Callable[[Path], dict]:
    def work(out_path: Path) -> dict:
        timings = image_engine.generate(
            prompt, width, height, seed, refs, out_path, lambda step: store.update(job_id, done=step)
        )
        return {"width": width, "height": height, "seed": seed, "ref_count": len(refs)} | timings

    return work


def _run(job_id: str, temporary: list[Path], work: Callable[[Path], dict]) -> None:
    """Runs one job on the worker; work writes the PNG and describes it."""
    name = f"{uuid.uuid4().hex}.png"
    try:
        if not store.begin(job_id):
            return
        result = {"url": f"/media/output/{name}"} | work(config.OUTPUT_DIR / name)
        store.update(job_id, status="done", done=store.get(job_id)["total"], result=result)
    except image_engine.EngineError as exc:
        store.update(job_id, status="failed", error=str(exc))
    except Exception:
        log.exception("Image %s failed", job_id)
        store.update(job_id, status="failed", error="Không tạo được ảnh. Hãy xem log máy chủ rồi thử lại.")
    finally:
        for path in temporary:
            path.unlink(missing_ok=True)
