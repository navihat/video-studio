"""Video projects: one folder per project with manifest.json, audio, images and the rendered video.

manifest.json is the contract between the web app and the Remotion renderer (remotion/render.mjs):
paths in it are relative to the project folder, so the folder can be rendered as it is.
"""

import copy
import json
import logging
import os
import re
import shutil
import threading
import uuid
from datetime import UTC, datetime
from pathlib import Path

import soundfile as sf

from app.core import config
from app.core.errors import InvalidInput, NotFound
from app.modules.skills import service as skills

log = logging.getLogger(__name__)

# Saves read, change and rewrite manifest.json; one at a time keeps them from overwriting each other.
_lock = threading.Lock()

_ID = re.compile(r"[0-9a-f]{32}")
_OUTPUT_IMAGE = re.compile(r"/media/output/([0-9a-f]{32}\.png)")
DIRECTION_KEYS = ("label", "bg", "actors", "overlay")
VIDEO_FORMAT = {"width": 1080, "height": 1920, "fps": 30}


def _dir(project_id: str) -> Path:
    directory = config.PROJECTS_DIR / project_id
    if not _ID.fullmatch(project_id) or not (directory / "manifest.json").is_file():
        raise NotFound("Không tìm thấy dự án này. Có thể nó đã bị xóa.")
    return directory


def _read(directory: Path) -> dict:
    return json.loads((directory / "manifest.json").read_text(encoding="utf-8"))


def _write(directory: Path, manifest: dict) -> None:
    # Replace in one step so a reader (the renderer) never sees half a file.
    temp = directory / "manifest.json.tmp"
    temp.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(temp, directory / "manifest.json")


def create(title: str, kind: str) -> dict:
    project_id = uuid.uuid4().hex
    directory = config.PROJECTS_DIR / project_id
    (directory / "audio").mkdir(parents=True)
    (directory / "images").mkdir()
    manifest = {
        "version": 1,
        "id": project_id,
        "title": title,
        "kind": kind,
        "status": "draft",
        "created_at": datetime.now(UTC).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "request": "",
        "skill": None,
        "format": VIDEO_FORMAT,
        "images": {"system_prompt": "", "size": "576x1024", "seed": None},
        "audio": None,
        "characters": [],
        "scenes": [],
        "output": None,
        "error": None,
    }
    _write(directory, manifest)
    return manifest


def list_all() -> list[dict]:
    summaries = []
    for path in config.PROJECTS_DIR.glob("*/manifest.json"):
        try:
            manifest = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            log.warning("Skipping unreadable project manifest %s", path)
            continue
        scenes = manifest["scenes"]
        summaries.append(
            {
                "id": manifest["id"],
                "title": manifest["title"],
                "kind": manifest["kind"],
                "status": manifest["status"],
                "created_at": manifest["created_at"],
                "scene_count": len(scenes),
                "images_done": sum(1 for s in scenes if s["props"]["image"]),
                "has_audio": manifest["audio"] is not None,
            }
        )
    return sorted(summaries, key=lambda s: s["created_at"], reverse=True)


def get(project_id: str) -> dict:
    return _read(_dir(project_id))


def update(project_id: str, changes: dict) -> dict:
    """changes holds only what the caller set: title, request and/or skill_id (None clears it)."""
    with _lock:
        directory = _dir(project_id)
        manifest = _read(directory)
        if changes.get("title") is not None:
            manifest["title"] = changes["title"]
        if changes.get("request") is not None:
            manifest["request"] = changes["request"]
        if "skill_id" in changes:
            skill = changes["skill_id"] and skills.get(changes["skill_id"])
            manifest["skill"] = skill and {"id": skill["id"], "name": skill["name"]}
        _write(directory, manifest)
        return manifest


def delete(project_id: str) -> None:
    with _lock:
        shutil.rmtree(_dir(project_id))


def _copy_image(directory: Path, name: str) -> None:
    source = config.OUTPUT_DIR / name
    if not source.is_file():
        raise NotFound("Không tìm thấy một ảnh của dự án. Hãy tạo lại ảnh đó.")
    target = directory / "images" / name
    if not target.exists():
        shutil.copyfile(source, target)


def _stale_render_reset(manifest: dict, before: tuple) -> None:
    """A finished or failed render no longer matches the project once its content changes."""
    if manifest["status"] in ("done", "failed") and (manifest["images"], manifest["scenes"], manifest["audio"]) != before:
        manifest["status"] = "draft"


def save_storyboard(project_id: str, images: dict, scenes: list[dict]) -> dict:
    """Replaces the scenes and image settings with what the storyboard editor holds."""
    ids = [scene["id"] for scene in scenes]
    if len(set(ids)) != len(ids):
        raise InvalidInput("Có hai cảnh trùng mã. Hãy tải lại trang rồi thử lại.")

    with _lock:
        directory = _dir(project_id)
        manifest = _read(directory)
        before = copy.deepcopy((manifest["images"], manifest["scenes"], manifest["audio"]))
        previous = {scene["id"]: scene for scene in manifest["scenes"]}

        saved = []
        for scene in scenes:
            old = previous.get(scene["id"], {})
            image, info = None, None
            if scene["image"]:
                name = _OUTPUT_IMAGE.fullmatch(scene["image"]["url"])[1]
                _copy_image(directory, name)
                image = f"images/{name}"
                info = {k: scene["image"][k] for k in ("width", "height", "seed", "elapsed_s")}
            saved.append(
                {
                    "id": scene["id"],
                    "start_s": old.get("start_s"),
                    "end_s": old.get("end_s"),
                    "speech_end_s": old.get("speech_end_s"),
                    "text": scene["text"],
                    "voice": old.get("voice", ""),
                    "type": "illustration",
                    "props": {
                        **{k: v for k, v in old.get("props", {}).items() if k in DIRECTION_KEYS},
                        "prompt": scene["prompt"],
                        "image": image,
                        "image_info": info,
                    },
                    "transition": "fade",
                }
            )

        # The recording only fits the exact lines it was made from.
        if manifest["audio"] and [(s["id"], s["text"]) for s in saved] != [
            (s["id"], s["text"]) for s in manifest["scenes"]
        ]:
            manifest["audio"] = None
            for scene in saved:
                scene["start_s"] = scene["end_s"] = scene["speech_end_s"] = None

        manifest["images"] = images
        manifest["scenes"] = saved
        _stale_render_reset(manifest, before)
        _write(directory, manifest)

        used = {Path(s["props"]["image"]).name for s in saved if s["props"]["image"]}
        for file in (directory / "images").iterdir():
            if file.name not in used:
                file.unlink()
        return manifest


def save_direction(project_id: str, cast: list[dict], directions: list[dict]) -> dict:
    """Stores the cast and what each scene's figures do; scenes are matched by id."""
    cast_ids = {c["id"] for c in cast}
    if len(cast_ids) != len(cast):
        raise InvalidInput("Có hai nhân vật trùng mã. Hãy đổi mã một nhân vật.")
    by_scene = {d["id"]: d for d in directions}

    with _lock:
        directory = _dir(project_id)
        manifest = _read(directory)
        before = copy.deepcopy((manifest["images"], manifest["scenes"], manifest["audio"]))
        known = {s["id"] for s in manifest["scenes"]}
        if unknown := sorted(set(by_scene) - known):
            raise InvalidInput(f"Không có cảnh {', '.join(unknown)} trong dự án. Hãy lưu kịch bản các cảnh trước.")
        for scene_id, d in by_scene.items():
            if missing := sorted({a["who"] for a in d["actors"]} - cast_ids):
                raise InvalidInput(f"Cảnh {scene_id} dùng nhân vật {', '.join(missing)} chưa có trong danh sách nhân vật.")
        manifest["characters"] = cast
        for scene in manifest["scenes"]:
            d = by_scene.get(scene["id"])
            if d:
                scene["props"].update({k: d[k] for k in DIRECTION_KEYS})
        _stale_render_reset(manifest, before)
        _write(directory, manifest)
        return manifest


def attach_narration(project_id: str, audio_id: str) -> dict:
    """Takes a finished narration as the project's voice track and times every scene from it."""
    wav = config.OUTPUT_DIR / f"{audio_id}.wav"
    meta = config.NARRATIONS_DIR / f"{audio_id}.json"
    if not wav.is_file() or not meta.is_file():
        raise NotFound("Không tìm thấy audio này. Hãy tạo lại giọng đọc.")
    segments = json.loads(meta.read_text(encoding="utf-8"))["segments"]

    with _lock:
        directory = _dir(project_id)
        manifest = _read(directory)
        before = copy.deepcopy((manifest["images"], manifest["scenes"], manifest["audio"]))
        scenes = manifest["scenes"]
        if len(segments) != len(scenes) or any(seg["text"] != scene["text"] for seg, scene in zip(segments, scenes)):
            raise InvalidInput("Audio này không khớp với lời đọc hiện tại của các cảnh. Hãy tạo lại giọng đọc.")

        duration = sf.info(wav).duration
        shutil.copyfile(wav, directory / "audio" / "narration.wav")
        for i, (seg, scene) in enumerate(zip(segments, scenes)):
            scene["start_s"] = 0.0 if i == 0 else seg["start_s"]
            scene["end_s"] = segments[i + 1]["start_s"] if i + 1 < len(segments) else round(duration, 2)
            scene["speech_end_s"] = seg["end_s"]
            scene["voice"] = seg["voice"]
        manifest["audio"] = {"file": "audio/narration.wav", "duration_s": round(duration, 2)}
        _stale_render_reset(manifest, before)
        _write(directory, manifest)
        return manifest
