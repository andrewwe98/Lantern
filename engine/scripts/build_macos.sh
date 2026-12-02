#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
python3 -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/pip install -r requirements.txt
.venv/bin/pyinstaller \
  --noconfirm \
  --clean \
  --name lantern-engine \
  --onedir \
  --collect-all uvicorn \
  --collect-all pydantic \
  launcher.py

echo "Built Apple Silicon engine at engine/dist/lantern-engine"
