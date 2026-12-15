from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from app.core import config

Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
RequestText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=config.MAX_REQUEST_CHARS)]
Size = Annotated[str, StringConstraints(pattern=r"^\d{3,4}x\d{3,4}$")]
Seed = Annotated[int, Field(ge=0, le=2**31 - 1)]
Status = Literal["draft", "queued", "rendering", "done", "failed"]


# ---- requests ----


class ProjectCreate(BaseModel):
    title: Title
    kind: Literal["story", "knowledge"] = "story"


class ProjectUpdate(BaseModel):
    title: Title | None = None
    request: RequestText | None = None
    skill_id: str | None = None  # null removes the skill; leave it out to keep the current one


class ImageSettings(BaseModel):
    system_prompt: Annotated[str, StringConstraints(strip_whitespace=True, max_length=config.MAX_SYSTEM_PROMPT_CHARS)] = ""
    size: Size = "576x1024"
    seed: Seed | None = None


class SceneImage(BaseModel):
    """A finished image from /api/images, identified by its /media/output URL."""

    url: Annotated[str, StringConstraints(pattern=r"^/media/output/[0-9a-f]{32}\.png$")]
    width: int
    height: int
    seed: int | None = None
    elapsed_s: float


class SceneInput(BaseModel):
    id: Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9-]{1,40}$")]
    text: Annotated[str, StringConstraints(strip_whitespace=True, max_length=config.MAX_TEXT_CHARS)] = ""
    prompt: Annotated[str, StringConstraints(strip_whitespace=True, max_length=config.MAX_PROMPT_CHARS)] = ""
    image: SceneImage | None = None


class StoryboardUpdate(BaseModel):
    images: ImageSettings
    scenes: Annotated[list[SceneInput], Field(max_length=config.MAX_SCENES)]


Color = Annotated[str, StringConstraints(pattern=r"^#[0-9a-fA-F]{6}$")]
Pose = Literal["stand", "wave", "point", "talk", "sad", "arms_up", "shrug", "hug", "think", "nod", "laugh"]
Face = Literal["smile", "sad", "o", "flat", "talk"]


class Character(BaseModel):
    """A stick figure: same skeleton for everyone, different body, hair, hat and props."""

    id: Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9-]{1,40}$")]
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
    shirt: Color = "#93c5fd"
    pants: Color = "#374151"
    build: Literal["slim", "round", "broad"] = "round"
    height: Annotated[float, Field(ge=0.8, le=1.2)] = 1.0
    hair: Literal["none", "short", "spiky", "long", "bun", "pigtails"] = "short"
    hair_color: Color = "#1f2937"
    hat: Literal["none", "cap", "detective", "beanie", "hood"] = "none"
    hat_color: Color = "#6b7280"
    glasses: bool = False
    tie: Color | None = None
    prop: Literal["none", "folder", "magnifier", "paper"] = "none"


class Key(BaseModel):
    at: Annotated[float, Field(ge=0, le=60)]  # seconds after the scene starts
    pose: Pose = "stand"
    face: Face = "smile"
    # Walks from where the figure is to x, taking dur seconds, facing the way it goes.
    x: Annotated[float, Field(ge=-400, le=1480)] | None = None
    dur: Annotated[float, Field(ge=0.3, le=30)] = 2.0


class Say(BaseModel):
    t: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    at: Annotated[float, Field(ge=0, le=60)]
    until: Annotated[float, Field(ge=0, le=60)] | None = None


class Actor(BaseModel):
    who: str  # a Character id
    x: Annotated[float, Field(ge=-400, le=1480)]  # start; beyond 0..1080 means off screen
    y: Annotated[float, Field(ge=450, le=1500)] = 1290  # where the feet are
    size: Annotated[float, Field(ge=150, le=700)] = 380  # height in pixels
    flip: bool = False  # faces left
    seated: bool = False
    keys: Annotated[list[Key], Field(min_length=1, max_length=40)]
    say: Annotated[list[Say], Field(max_length=10)] = []


class SceneDirection(BaseModel):
    id: str
    label: Annotated[str, StringConstraints(strip_whitespace=True, max_length=22)] = ""
    bg: Literal["cream", "dark", "end"] = "cream"
    actors: Annotated[list[Actor], Field(max_length=8)] = []
    overlay: Annotated[list[dict], Field(max_length=20)] = []  # see remotion/src/Overlay.jsx


class DirectionUpdate(BaseModel):
    cast: Annotated[list[Character], Field(max_length=12)]
    scenes: list[SceneDirection]


class NarrationAttach(BaseModel):
    audio_id: Annotated[str, StringConstraints(pattern=r"^[0-9a-f]{32}$")]


# ---- manifest.json (see remotion/render.mjs, which reads it) ----


class VideoFormat(BaseModel):
    width: int
    height: int
    fps: int


class Audio(BaseModel):
    file: str
    duration_s: float


class ImageInfo(BaseModel):
    width: int
    height: int
    seed: int | None = None
    elapsed_s: float


class SceneProps(BaseModel):
    prompt: str = ""
    image: str | None = None  # relative to the project folder
    image_info: ImageInfo | None = None
    # Direction: stick figures drawn by Remotion instead of (or on top of) an image.
    label: str = ""
    bg: Literal["cream", "dark", "end"] = "cream"
    actors: list[Actor] = []
    overlay: list[dict] = []


class Scene(BaseModel):
    id: str
    # Contiguous: a scene ends where the next begins. speech_end_s is when the voice stops.
    start_s: float | None = None
    end_s: float | None = None
    speech_end_s: float | None = None
    text: str
    voice: str
    type: Literal["illustration"]
    props: SceneProps
    transition: Literal["fade"]


class SkillRef(BaseModel):
    id: str
    name: str


class Output(BaseModel):
    file: str
    duration_s: float


class Manifest(BaseModel):
    version: int
    id: str
    title: str
    kind: Literal["story", "knowledge"]
    status: Status
    created_at: str
    request: str
    skill: SkillRef | None = None  # an uploaded SKILL.md the video should follow, in backend/data/skills/<id>/
    format: VideoFormat
    images: ImageSettings
    audio: Audio | None = None
    characters: list[Character] = []
    scenes: list[Scene]
    output: Output | None = None
    error: str | None = None


class ProjectSummary(BaseModel):
    id: str
    title: str
    kind: Literal["story", "knowledge"]
    status: Status
    created_at: str
    scene_count: int
    images_done: int
    has_audio: bool
