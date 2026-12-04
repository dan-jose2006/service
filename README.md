# RiceGuard AI

### Intelligent Rice Crop Weed Detection & Precision Agronomy Platform

RiceGuard AI is an agricultural AI intelligence platform built with **React 18, Vite 5, TypeScript, Tailwind CSS**, and **Python FastAPI**, powered by a production **YOLOv8s** model trained on a **50,000-image** drone & field dataset across **12 botanical classes** (Class 0: `Oryza_sativa_Rice` + Classes 1–11: Botanical Weed Species).

The repository includes the pre-trained 50k ONNX & PyTorch weights inside `storage/models/` so teammates can clone and run production inference immediately.

---

## 1-Click Teammate Quickstart

### Prerequisites
- **Node.js** (v18+)
- **Python** (v3.10+)
- **Git**

### Clone & Launch
```bash
git clone https://github.com/dan-jose2006/service.git
cd service
```

- **Windows**: Double-click `setup_and_run.bat` (or run `setup_and_run.bat` in terminal).
- **macOS / Linux**:
  ```bash
  chmod +x setup_and_run.sh
  ./setup_and_run.sh
  ```

The setup script automatically:
1. Copies `.env.example` to `.env` (if not already present).
2. Creates `backend/venv` and installs `backend/requirements.txt`.
3. Installs root & `frontend/` npm dependencies.
4. Launches FastAPI (`http://localhost:8000`) and Vite (`http://localhost:5173`) via `npm run dev` and opens the dashboard in your browser.

---

## Key Capabilities

- **Production 12-Class YOLOv8s + ExG Hybrid Inference (`<350 ms`)**:
  - `ONNXInferenceEngine` (`storage/models/rice_weed_detector.onnx`) runs single-pass `640x640` ONNX inference combined with fast Excess Green (`ExG`) + HSV morphological foliage refinement.
  - Class 0 (`Oryza_sativa_Rice` → `Rice Crop`) and Classes 1–11 (`Alternanthera_philoxeroide`, `Centella_asiatica`, `Commelina_benghalensis`, `Cyperus_ochraceus`, `Fimbristylis_littoralis`, `Ipomoea_aquatic`, `Marsilea_minuta`, `Panicum_repens`, `Paspalum_scrobiculatum`, `Pteris_vittata`, `Synedrella_nodiflora`).
- **Real-Time 60 FPS Drone Video Tracking (`/video`)**:
  - Live `<canvas>` HUD overlay directly on top of the playing `<video>` player with client-side ExG+HSV tracking, keyframe box interpolation, and synchronized `Frame Detections` & timeline scrubbing.
- **Standalone Browser Cloud Mode**:
  - When deployed to static cloud hosting (Hugging Face Static Spaces / Vercel) without a Python backend, the frontend automatically runs in-browser `<canvas>` ExG/HSV detection, loads embedded 50k validation telemetry (`mAP@50: 94.80%`, `mAP@50-95: 85.26%`, `Precision: 93.22%`, `Recall: 87.33%`), and persists scans in `localStorage`.

---

## Cloud & GitHub 1-Click Deployment

1. Add your Hugging Face write token inside `.env` (never commit `.env`):
   ```ini
   HF_TOKEN=hf_your_secret_token
   HF_SPACE_REPO=kiasofficaial/riceguard-ai
   ```
2. Run `deploy_update.bat` (or `npm run deploy` for Hugging Face upload alone):
   - Builds `frontend/dist` and copies `index.html` to `404.html` for SPA routing.
   - Uploads `frontend/dist` to Hugging Face Spaces via `deploy_hf.py`.
   - Commits and pushes code updates to GitHub.

---

## Verification & Automated Tests

```bash
# Run backend database, engine, and pytest API test suite
npm run test:backend

# Build production frontend bundle
npm run build
```
