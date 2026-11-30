# RiceGuard AI — University HPC Server Migration & Deployment Guide

This guide details the end-to-end procedure for deploying RiceGuard AI on a Linux-based university High-Performance Computing (HPC) cluster.

---

## 1. Architecture Highlights for HPC Portability

From Day 1, RiceGuard AI was architected for zero-friction migration to institutional research infrastructure:

1. **Path Independence**: All internal filesystem references use Python's `pathlib.Path`. No Windows-style backslashes or hardcoded drives are present.
2. **Decoupled Data Storage**: Uploaded agricultural photos, annotated outputs, and model weights reside in `storage/` separate from codebase logic.
3. **Hardware Independence**: The inference adapter detects available execution providers (`CUDAExecutionProvider` / `torch.cuda` with automatic fallback to CPU).
4. **Non-Root Compatibility**: Operates entirely within user space via Python virtual environments or Apptainer / Singularity containers without needing `sudo` or root privileges.
5. **PostgreSQL Migration Ready**: The SQLAlchemy layer can be pointed to institutional PostgreSQL clusters simply by changing `DATABASE_URL`.

---

## 2. Transferring Application to HPC Server

From your local machine, transfer the project directory to your home or scratch directory on the HPC cluster using `rsync` or `scp`:

```bash
# Using rsync to transfer the repository (excluding local virtualenv and node_modules)
rsync -avz --exclude 'backend/venv' --exclude 'frontend/node_modules' --exclude 'node_modules' \
  ./ user@hpc.university.edu:~/riceguard-ai/
```

Or clone the institutional Git repository:
```bash
git clone https://github.com/university-agri/riceguard-ai.git ~/riceguard-ai
cd ~/riceguard-ai
```

---

## 3. Environment Configuration

Copy the example environment file:
```bash
cp .env.example .env
```

Edit `.env` using your preferred editor (`nano .env` or `vim .env`):
```ini
ENVIRONMENT=production
PROJECT_NAME="RiceGuard AI"
VERSION="1.0.0"

# Set to 'production' once model weights are available
INFERENCE_MODE=production
MODEL_PATH=storage/models/rice_weed_detector.onnx
MODEL_FORMAT=onnx
INFERENCE_DEVICE=cuda

# Database (SQLite locally or institutional PostgreSQL)
# DATABASE_URL=postgresql://user:password@pg.hpc.university.edu:5432/riceguard
DATABASE_URL=sqlite:///storage/riceguard.db

# Storage directory (can be mounted on high-speed Lustre/NFS scratch storage)
STORAGE_DIR=storage
CONFIDENCE_THRESHOLD=0.40
MAX_UPLOAD_SIZE_MB=50
```

---

## 4. Native Linux Deployment (Without Docker / Root)

Most academic HPC clusters do not grant Docker privileges. Use the standard modules and Python virtual environment approach:

### Step 4.1: Load HPC Modules
```bash
# Example environment module loading on Slurm/Lmod
module load python/3.11
module load cuda/12.2
module load nodejs/20
```

### Step 4.2: Setup Python Virtual Environment with CUDA Support
```bash
python3 -m venv backend/venv
source backend/venv/bin/activate

# Upgrade pip
pip install --upgrade pip

# Install core backend requirements
pip install -r backend/requirements.txt

# For ONNX GPU Inference with CUDA:
pip install onnxruntime-gpu

# Or for PyTorch GPU Inference:
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu121
```

### Step 4.3: Build Frontend Production Assets
```bash
npm install
npm --prefix frontend install
npm --prefix frontend run build
```

---

## 5. Alternative HPC Containerization: Apptainer / Singularity

If your university HPC cluster uses Apptainer (formerly Singularity), create an Apptainer definition file `Apptainer.def`:

```singularity
Bootstrap: docker
From: nvidia/cuda:12.2.0-base-ubuntu22.04

%post
    apt-get update && apt-get install -y python3 python3-pip python3-venv git
    mkdir -p /app
    cd /app
    python3 -m venv venv
    . venv/bin/activate
    pip install fastapi uvicorn pydantic sqlalchemy pillow numpy onnxruntime-gpu

%runscript
    cd /app/riceguard-ai
    . /app/venv/bin/activate
    exec uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```

Build the container on a machine with build privileges:
```bash
apptainer build riceguard.sif Apptainer.def
```

Run on the HPC compute node:
```bash
apptainer run --nv --bind /scratch/user/riceguard/storage:/app/riceguard-ai/storage riceguard.sif
```

---

## 6. Submitting as a Slurm Batch Job

Create `run_riceguard.slurm`:
```bash
#!/bin/bash
#SBATCH --job-name=riceguard-ai
#SBATCH --nodes=1
#SBATCH --ntasks=1
#SBATCH --cpus-per-task=8
#SBATCH --gres=gpu:1
#SBATCH --time=24:00:00
#SBATCH --mem=32G
#SBATCH --output=riceguard_%j.log

echo "Starting RiceGuard AI on compute node: $(hostname)"

module load python/3.11 cuda/12.2 nodejs/20
source backend/venv/bin/activate

# Start backend
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

# Serve static frontend via node or caddy
npx serve -s frontend/dist -l 5173 &
FRONTEND_PID=$!

echo "RiceGuard running. Tunnel via: ssh -L 5173:$(hostname):5173 -L 8000:$(hostname):8000 user@hpc.university.edu"

wait $BACKEND_PID $FRONTEND_PID
```

Submit the job:
```bash
sbatch run_riceguard.slurm
```

---

## 7. Connecting the Trained Model Weights

When university model training completes:

1. Copy the output weights file (e.g., `best_weed_detector.onnx` or `best_weed_detector.pt`) into:
   ```bash
   cp best_weed_detector.onnx ~/riceguard-ai/storage/models/rice_weed_detector.onnx
   ```
2. In `.env`, set:
   ```ini
   INFERENCE_MODE=production
   MODEL_FORMAT=onnx
   MODEL_PATH=storage/models/rice_weed_detector.onnx
   INFERENCE_DEVICE=cuda
   ```
3. Restart or reload the backend.
4. Verify by checking `GET /api/model/info`:
   - `model_status` will transition to `"Loaded"`.
   - `device` will show `"CUDAExecutionProvider"`.
   - All detection requests will now be computed using the genuine trained deep learning model!

---

## 8. Institutional Handover Protocol

When transferring this software to another university research team:

1. Provide the complete repository archive containing `backend/`, `frontend/`, `deployment/`, `docs/`, and `storage/`.
2. Hand over the trained weights in `storage/models/`.
3. Provide the exported database (`storage/riceguard.db` or PostgreSQL dump).
4. Direct the new researchers to `docs/ARCHITECTURE.md` and this deployment manual.

