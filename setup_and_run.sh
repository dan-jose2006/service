#!/usr/bin/env bash
set -e

cd "$(dirname "$0")"

echo "============================================================"
echo "  RiceGuard AI - 1-Click Setup & Launch (macOS / Linux)"
echo "============================================================"

if [ ! -f ".env" ]; then
  echo "[1/4] Creating .env from .env.example..."
  cp .env.example .env
else
  echo "[1/4] .env already exists, keeping current configuration."
fi

if [ ! -f "backend/venv/bin/python" ]; then
  echo "[2/4] Creating Python virtual environment in backend/venv..."
  python3 -m venv backend/venv
  backend/venv/bin/python -m pip install --upgrade pip
  backend/venv/bin/pip install -r backend/requirements.txt
else
  echo "[2/4] Python backend/venv already present."
fi

if [ ! -d "node_modules" ]; then
  echo "[3/4] Installing root Node dependencies..."
  npm install
fi

if [ ! -d "frontend/node_modules" ]; then
  echo "[3/4] Installing frontend Node dependencies..."
  npm --prefix frontend install
else
  echo "[3/4] Node dependencies already installed."
fi

echo "[4/4] Launching FastAPI Backend (port 8000) and React Frontend (port 5173)..."
if command -v xdg-open >/dev/null 2>&1; then
  (sleep 4 && xdg-open "http://localhost:5173") &
elif command -v open >/dev/null 2>&1; then
  (sleep 4 && open "http://localhost:5173") &
fi

npm run dev
