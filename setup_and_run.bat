@echo off
setlocal enabledelayedexpansion
echo ============================================================
echo   RiceGuard AI - 1-Click Setup ^& Launch (Windows)
echo ============================================================

cd /d "%~dp0"

if not exist ".env" (
    echo [1/4] Creating .env from .env.example...
    copy /Y ".env.example" ".env" >nul
) else (
    echo [1/4] .env already exists, keeping current configuration.
)

if not exist "backend\venv\Scripts\python.exe" (
    echo [2/4] Creating Python virtual environment in backend\venv...
    python -m venv backend\venv
    if errorlevel 1 (
        echo ERROR: Python 3.10+ is required. Please install Python and try again.
        pause
        exit /b 1
    )
    echo Installing Python backend dependencies...
    backend\venv\Scripts\python.exe -m pip install --upgrade pip
    backend\venv\Scripts\pip.exe install -r backend\requirements.txt
) else (
    echo [2/4] Python backend\venv already present.
)

if not exist "node_modules" (
    echo [3/4] Installing root Node dependencies...
    call npm install
)
if not exist "frontend\node_modules" (
    echo [3/4] Installing frontend Node dependencies...
    call npm --prefix frontend install
) else (
    echo [3/4] Node dependencies already installed.
)

echo [4/4] Launching FastAPI Backend (port 8000) and React Frontend (port 5173)...
start "" cmd /c "timeout /t 4 >nul && start http://localhost:5173"
call npm run dev
