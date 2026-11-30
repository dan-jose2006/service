# RiceGuard AI

### Intelligent Rice Crop Weed Detection & Monitoring Platform

RiceGuard AI is an agricultural AI intelligence and scientific research platform designed for precision weed localization and agronomic crop health monitoring in rice cultivation.

The platform provides a production-quality SaaS dashboard built with **React, Vite, TypeScript, and Tailwind CSS**, backed by a high-performance **Python FastAPI** service. It features a decoupled inference architecture adhering to the **Adapter pattern**, allowing seamless switching between a deterministic **DemoInferenceEngine** (active during initial deployment) and production **ONNX / PyTorch** models trained on university HPC server infrastructure.

---

## Key Features

- **10 Core Workspaces**:
  1. **Overview Dashboard**: High-level telemetry, weed distribution charts, detection trends, and recent field evaluations.
  2. **AI Detection Workspace**: Interactive image analysis with confidence sliders, bounding-box overlays, and botanical species identification.
  3. **Batch Analysis**: Multi-image asynchronous queue for aerial drone and ground survey photo sets.
  4. **Video Stream Analysis**: Uniform keyframe extraction and timeline scrubber for drone flyovers.
  5. **Live Camera Inspection**: Real-time browser webcam capture and frame analysis.
  6. **Analytics & Trends**: Botanical species breakdown and confidence distribution charts (using real SQLite data).
  7. **Detection History**: Searchable archive with side-by-side inspection, downloads, and deletion.
  8. **Model & HPC Information**: Detailed runtime telemetry, model format metadata, and HPC deployment sequence.
  9. **System Status**: Host hardware monitoring (CPU, RAM, disk space) and API health telemetry.
  10. **Platform Settings**: Runtime inference mode toggling, sensitivity configuration, and storage preferences.

- **Research-Grade Visual Identity**:
  - Deep charcoal theme (`#0B0F10`, `#12181B`) with emerald green primary accents.
  - Subtle borders and typography (Inter / Geist).
  - Prominent **DEMO MODE** indicators ensuring scientific transparency while awaiting HPC model training.
  - No fabricated accuracy or precision metrics.

---

## Technology Stack

- **Frontend**: React 18, Vite 5, TypeScript, Tailwind CSS, Lucide React, Framer Motion, Recharts, TanStack Query.
- **Backend**: Python 3.11, FastAPI, Uvicorn, SQLAlchemy, Pillow, NumPy, Psutil, Pytest.
- **AI Adapters**: `DemoInferenceEngine`, `ONNXInferenceEngine` (ONNX Runtime), `PyTorchInferenceEngine` (TorchScript / PyTorch).
- **Database**: SQLite (migration-ready for PostgreSQL).
- **Deployment**: Docker, Docker Compose, Apptainer/Singularity, Slurm HPC scripts.

---

## One-Command Development

Start both the FastAPI backend and Vite frontend concurrently with a single command from the project root:

```bash
npm run dev
```

- **Frontend Application**: [http://localhost:5173](http://localhost:5173)
- **FastAPI Backend**: [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Interactive ReDoc**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

## Initial Setup Instructions

### Prerequisites
- Node.js (v18+)
- Python (v3.10+)

### Windows Setup
```powershell
# 1. Install root dependencies
npm install

# 2. Install frontend dependencies
npm --prefix frontend install

# 3. Create Python virtual environment
python -m venv backend/venv

# 4. Install backend dependencies
backend\venv\Scripts\pip install -r backend\requirements.txt

# 5. Run automated backend test suite
backend\venv\Scripts\python -m pytest backend\tests\

# 6. Start the unified development server
npm run dev
```

### Linux / macOS Setup
```bash
# 1. Install root dependencies
npm install

# 2. Install frontend dependencies
npm --prefix frontend install

# 3. Create Python virtual environment
python3 -m venv backend/venv

# 4. Install backend dependencies
source backend/venv/bin/activate
pip install -r backend/requirements.txt

# 5. Run automated test suite
python -m pytest backend/tests/

# 6. Start unified development server
npm run dev
```

---

## Connecting the Trained HPC Model

When deep learning model training completes on the university HPC cluster (scheduled in ~1 week):

1. Export the model weights as an ONNX file (`rice_weed_detector.onnx`) or PyTorch checkpoint (`rice_weed_detector.pt`).
2. Place the weights file in `storage/models/`.
3. In `.env`, set:
   ```ini
   INFERENCE_MODE=production
   MODEL_FORMAT=onnx
   MODEL_PATH=storage/models/rice_weed_detector.onnx
   INFERENCE_DEVICE=auto
   ```
4. Restart the backend. The platform will automatically load the model weights with hardware acceleration.

See `docs/HPC_DEPLOYMENT.md` for detailed Slurm, Apptainer, and CUDA configuration instructions.

---

## Verification & Automated Tests

To run the automated backend test suite:
```bash
npm run test:backend
# or
backend\venv\Scripts\python -m pytest backend\tests\
```

---

## License

Rice Crop Agricultural Intelligence Project — Institutional Research & Educational Use.

