import os
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict

# Base directory of the project
BASE_DIR = Path(__file__).resolve().parent.parent.parent.parent
BACKEND_DIR = Path(__file__).resolve().parent.parent.parent


def _resolve_writable_storage(preferred: Path) -> Path:
    try:
        preferred.mkdir(parents=True, exist_ok=True)
        if os.access(preferred, os.W_OK):
            return preferred
    except Exception:
        pass
    fallback = Path("/tmp/riceguard_storage")
    fallback.mkdir(parents=True, exist_ok=True)
    return fallback


DEFAULT_STORAGE_DIR = _resolve_writable_storage(BASE_DIR / "storage")
DEFAULT_DB_PATH = (
    BASE_DIR / "riceguard.db"
    if os.access(BASE_DIR, os.W_OK)
    else DEFAULT_STORAGE_DIR / "riceguard.db"
)


class Settings(BaseSettings):
    PROJECT_NAME: str = "RiceGuard AI"
    VERSION: str = "2.0.0"
    API_V1_STR: str = "/api"
    ENVIRONMENT: str = "development"

    # Database
    DATABASE_URL: str = f"sqlite:///{DEFAULT_DB_PATH}"

    # Storage paths (using pathlib for cross-platform Linux/HPC/Windows support)
    STORAGE_DIR: Path = DEFAULT_STORAGE_DIR
    UPLOAD_DIR: Path = DEFAULT_STORAGE_DIR / "uploads"
    PROCESSED_DIR: Path = DEFAULT_STORAGE_DIR / "processed"
    MODELS_DIR: Path = BASE_DIR / "storage" / "models"

    # AI Inference Configuration
    INFERENCE_MODE: str = "production"  # 'demo' or 'production'
    MODEL_PATH: str = str(BASE_DIR / "storage" / "models" / "rice_weed_detector.onnx")
    MODEL_FORMAT: str = "onnx"  # 'onnx' or 'pytorch'
    INFERENCE_DEVICE: str = "auto"  # 'auto', 'cpu', 'cuda'
    CONFIDENCE_THRESHOLD: float = 0.20

    # Upload constraints
    MAX_UPLOAD_SIZE_MB: int = 50
    ALLOWED_IMAGE_EXTENSIONS: List[str] = ["jpg", "jpeg", "png", "webp"]
    ALLOWED_VIDEO_EXTENSIONS: List[str] = ["mp4", "avi", "mov", "mkv"]

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "http://localhost:3000",
    ]

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

    def init_storage(self):
        """Ensure all storage directories exist."""
        self.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        self.PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
        self.MODELS_DIR.mkdir(parents=True, exist_ok=True)


settings = Settings()
settings.init_storage()
