from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[2]
# Built React app (npm run build). Served by FastAPI so one process runs everything.
FRONTEND_DIST = BACKEND_DIR.parent / "frontend" / "dist"

# Runtime data (not source code): cloned voice samples and generated audio.
DATA_DIR = BACKEND_DIR / "data"
VOICES_DIR = DATA_DIR / "voices"
OUTPUT_DIR = DATA_DIR / "output"

MAX_TEXT_CHARS = 5000
MIN_REF_SECONDS = 2.0  # shorter clips give unusable clones
MAX_UPLOAD_BYTES = 20 * 1024 * 1024

# A narration is synthesized in the background at roughly real-time speed on CPU.
MAX_NARRATION_LINES = 300
MAX_NARRATION_CHARS = 15000

ASSETS_DIR = BACKEND_DIR / "assets"
# Per-narration metadata (segment texts and timings), so a reel can be made later from the audio id.
NARRATIONS_DIR = DATA_DIR / "narrations"

# Uploaded audio/video waiting for transcription; deleted when the job ends.
UPLOADS_DIR = DATA_DIR / "uploads"
MAX_TRANSCRIBE_BYTES = 500 * 1024 * 1024

# One folder per video project: manifest.json, audio, images and the rendered video.
PROJECTS_DIR = DATA_DIR / "projects"
MAX_REQUEST_CHARS = 2000

# SKILL.md files uploaded by users. Kept as data: nothing here is loaded as a Claude Code skill by itself.
SKILLS_DIR = DATA_DIR / "skills"
MAX_SKILL_BYTES = 200 * 1024
MAX_SKILLS = 50

# Image generation: prebuilt stable-diffusion.cpp binary, installed by run.sh.
SD_DIR = DATA_DIR / "sd-cpp"
MAX_PROMPT_CHARS = 1000
MAX_SYSTEM_PROMPT_CHARS = 500
MAX_SCENES = 50
MAX_REF_IMAGES = 3
MAX_REF_BYTES = 20 * 1024 * 1024
MAX_REF_SIDE = 1024  # larger references only cost VRAM and time
MAX_EDIT_SIDE = 1024  # larger images are upscaled ones: too big to repaint or enlarge again
