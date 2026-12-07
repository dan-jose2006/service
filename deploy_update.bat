@echo off
setlocal
cd /d "%~dp0"

echo ============================================================
echo   RiceGuard AI - 1-Click Production + GitHub Deploy
echo ============================================================

echo [1/3] Building local React frontend check (frontend\dist)...
cd frontend
call npm run build
if errorlevel 1 (
    echo ERROR: Frontend build failed.
    exit /b 1
)
cd ..

echo [2/3] Deploying Free Static Space + In-Browser 50k ONNX WASM to Hugging Face...
python deploy_hf.py
if errorlevel 1 (
    echo ERROR: Hugging Face Spaces deployment failed.
    exit /b 1
)

echo [3/3] Committing and pushing latest code to GitHub...
git add .
git diff --cached --quiet
if errorlevel 1 (
    git commit -m "Update RiceGuard AI"
) else (
    echo No new file changes to commit.
)
git -c http.sslBackend=openssl push

echo ============================================================
echo   Deployment Complete!
echo ============================================================
