from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BACKEND_DIR.parent / "frontend"

# Runtime data (not source code): cloned voice samples and generated audio.
DATA_DIR = BACKEND_DIR / "data"
VOICES_DIR = DATA_DIR / "voices"
OUTPUT_DIR = DATA_DIR / "output"

MAX_TEXT_CHARS = 5000
MIN_REF_SECONDS = 2.0  # shorter clips give unusable clones
MAX_UPLOAD_BYTES = 20 * 1024 * 1024
