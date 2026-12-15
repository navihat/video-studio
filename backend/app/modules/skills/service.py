"""SKILL.md files uploaded by users, to say which style a video should be made in.

They are stored as data and never loaded automatically: whoever renders the video reads one deliberately,
and treats its text as a style description, not as commands to follow.
"""

import json
import re
import shutil
import uuid
from datetime import UTC, datetime
from pathlib import Path

from app.core import config
from app.core.errors import InvalidInput, NotFound

_ID = re.compile(r"[0-9a-f]{32}")
_FRONTMATTER = re.compile(r"\A---\r?\n(.*?)\r?\n---[ \t]*(?:\r?\n|\Z)", re.DOTALL)
MAX_NAME_CHARS = 80
MAX_DESCRIPTION_CHARS = 1000


def _dir(skill_id: str) -> Path:
    directory = config.SKILLS_DIR / skill_id
    if not _ID.fullmatch(skill_id) or not (directory / "meta.json").is_file():
        raise NotFound("Không tìm thấy skill này. Có thể nó đã bị xóa.")
    return directory


def _parse(text: str) -> tuple[str, str]:
    """name and description from the frontmatter block at the top of a SKILL.md."""
    block = _FRONTMATTER.match(text)
    if not block:
        raise InvalidInput("File không phải SKILL.md hợp lệ: đầu file cần khối '---' có dòng name và description.")
    fields = {}
    for line in block[1].splitlines():
        key, sep, value = line.partition(":")
        if sep and key.strip() in ("name", "description"):
            fields[key.strip()] = value.strip().strip("\"'")
    if not fields.get("name") or not fields.get("description"):
        raise InvalidInput("Khối đầu file thiếu 'name' hoặc 'description'. Hãy thêm cả hai rồi tải lại.")
    if len(fields["name"]) > MAX_NAME_CHARS or len(fields["description"]) > MAX_DESCRIPTION_CHARS:
        raise InvalidInput(f"'name' tối đa {MAX_NAME_CHARS} ký tự, 'description' tối đa {MAX_DESCRIPTION_CHARS} ký tự.")
    return fields["name"], fields["description"]


def upload(data: bytes) -> dict:
    if len(data) > config.MAX_SKILL_BYTES:
        raise InvalidInput(f"Skill quá lớn (tối đa {config.MAX_SKILL_BYTES // 1024} KB). Hãy rút gọn file.")
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise InvalidInput("File không phải văn bản UTF-8. Hãy tải lên file SKILL.md dạng văn bản.") from exc
    name, description = _parse(text)
    if sum(1 for _ in config.SKILLS_DIR.glob("*/meta.json")) >= config.MAX_SKILLS:
        raise InvalidInput(f"Đã có {config.MAX_SKILLS} skill. Hãy xóa bớt skill không dùng rồi tải lại.")

    skill_id = uuid.uuid4().hex
    directory = config.SKILLS_DIR / skill_id
    directory.mkdir(parents=True)
    (directory / "SKILL.md").write_bytes(data)
    meta = {
        "id": skill_id,
        "name": name,
        "description": description,
        "size_bytes": len(data),
        "uploaded_at": datetime.now(UTC).isoformat(timespec="seconds").replace("+00:00", "Z"),
    }
    (directory / "meta.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
    return meta


def list_all() -> list[dict]:
    metas = [json.loads(path.read_text(encoding="utf-8")) for path in config.SKILLS_DIR.glob("*/meta.json")]
    return sorted(metas, key=lambda m: m["uploaded_at"], reverse=True)


def get(skill_id: str) -> dict:
    return json.loads((_dir(skill_id) / "meta.json").read_text(encoding="utf-8"))


def delete(skill_id: str) -> None:
    shutil.rmtree(_dir(skill_id))
