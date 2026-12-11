#!/usr/bin/env bash
# Start the whole app (API + web UI) on http://127.0.0.1:8000
set -euo pipefail
cd "$(dirname "$0")/backend"

if [ ! -x .venv/bin/uvicorn ]; then
  uv venv --python 3.12 .venv
  uv pip install --python .venv/bin/python -r requirements.txt
fi

exec .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port "${PORT:-8000}"
