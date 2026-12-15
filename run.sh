#!/usr/bin/env bash
# ./run.sh      build the UI if needed, then serve API + UI on http://127.0.0.1:8000
# ./run.sh dev  backend + Vite dev server (hot reload) on http://localhost:5173
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
PORT="${PORT:-8000}"

# Install Python dependencies on first run and whenever requirements.txt changes.
STAMP="$ROOT/backend/.venv/.requirements-installed"
if [ ! -x "$ROOT/backend/.venv/bin/uvicorn" ] || [ "$ROOT/backend/requirements.txt" -nt "$STAMP" ]; then
  (cd "$ROOT/backend" && { [ -d .venv ] || uv venv --python 3.12 .venv; } && uv pip install --python .venv/bin/python -r requirements.txt)
  touch "$STAMP"
fi

# Image engine: prebuilt stable-diffusion.cpp (Vulkan), pinned and checksummed. Linux x86_64 only.
SD_DIR="$ROOT/backend/data/sd-cpp"
if [ ! -x "$SD_DIR/sd-cli" ] && [ "$(uname -sm)" = "Linux x86_64" ]; then
  SD_ZIP=sd-master-999f489-bin-Linux-Ubuntu-24.04-x86_64-vulkan.zip
  mkdir -p "$SD_DIR"
  curl -fL -o "$SD_DIR/$SD_ZIP" "https://github.com/leejet/stable-diffusion.cpp/releases/download/master-1243-999f489/$SD_ZIP"
  echo "f6edff1c512b77f1a13d164b5a7f94417418e684f9cbc2c07cb6994058732eed  $SD_DIR/$SD_ZIP" | sha256sum -c
  python3 -I -m zipfile -e "$SD_DIR/$SD_ZIP" "$SD_DIR"
  rm "$SD_DIR/$SD_ZIP"
  chmod +x "$SD_DIR/sd-cli"
fi

# Upscaling weights (Real-ESRGAN, BSD-3), checksummed.
UPSCALER="$SD_DIR/RealESRGAN_x4plus_anime_6B.pth"
if [ ! -f "$UPSCALER" ]; then
  mkdir -p "$SD_DIR"
  curl -fL -o "$UPSCALER.part" "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.2.4/RealESRGAN_x4plus_anime_6B.pth"
  echo "f872d837d3c90ed2e05227bed711af5671a6fd1c9f7d7e91c911a61f155e99da  $UPSCALER.part" | sha256sum -c
  mv "$UPSCALER.part" "$UPSCALER"
fi

cd "$ROOT/frontend"
[ -d node_modules ] || npm ci

serve_backend() {
  cd "$ROOT/backend"
  exec .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port "$PORT"
}

if [ "${1:-}" = "dev" ]; then
  (serve_backend) &
  trap 'kill $! 2>/dev/null' EXIT
  PORT="$PORT" npm run dev
else
  # Rebuild when the UI was never built or any source file is newer than the build.
  if [ ! -f dist/index.html ] || [ -n "$(find src index.html package.json vite.config.js -newer dist/index.html -print -quit)" ]; then
    npm run build
  fi
  serve_backend
fi
