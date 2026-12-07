# Stage 1: Build React + Vite Frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# Stage 2: Python 3.11 FastAPI + YOLOv8s ONNX Runtime + Built Frontend on Port 7860
FROM python:3.11-slim
WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONPATH=/app \
    ENVIRONMENT=production \
    INFERENCE_MODE=production \
    MODEL_FORMAT=onnx \
    MODEL_PATH=/app/storage/models/rice_weed_detector.onnx \
    INFERENCE_DEVICE=cpu \
    CONFIDENCE_THRESHOLD=0.20

RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender1 \
    libgl1 \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

COPY backend/ ./backend/
COPY storage/models/ ./storage/models/
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Ensure non-root HF Spaces user (uid=1000) can write SQLite DB, uploads, and annotated media
RUN mkdir -p /app/storage/uploads /app/storage/processed \
    && chmod -R 777 /app/storage /app

EXPOSE 7860

CMD ["uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "7860"]
