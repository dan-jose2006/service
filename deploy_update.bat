@echo off
setlocal
cd /d "%~dp0"

echo ============================================================
echo   RiceGuard AI - 1-Click Production + GitHub Deploy
echo ============================================================

echo [1/4] Building production React frontend (frontend\dist)...
cd frontend
call npm run build
if errorlevel 1 (
    echo ERROR: Frontend build failed.
    exit /b 1
)
cd ..

echo [2/4] Preparing SPA 404.html fallback...
copy /Y "frontend\dist\index.html" "frontend\dist\404.html" >nul

echo [3/4] Deploying static production site to Hugging Face Spaces...
python deploy_hf.py
if errorlevel 1 (
    echo ERROR: Hugging Face Spaces deployment failed.
    exit /b 1
)

echo [4/4] Committing and pushing latest code to GitHub...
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
