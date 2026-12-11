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
