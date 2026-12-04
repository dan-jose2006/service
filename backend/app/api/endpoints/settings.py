from typing import Dict, Any
from fastapi import APIRouter
from pydantic import BaseModel, Field

from backend.app.core.config import settings
from backend.app.inference.inference_factory import reset_inference_engine

router = APIRouter(prefix="/settings", tags=["Settings"])


class SettingsUpdateSchema(BaseModel):
    confidence_threshold: float = Field(0.20, ge=0.10, le=0.99)
    inference_mode: str = Field("demo", description="'demo' or 'production'")
    theme_preference: str = Field("dark", description="UI theme preference")


@router.get("")
def get_application_settings() -> Dict[str, Any]:
    """Retrieve non-sensitive platform settings and environment indicators."""
    return {
        "project_name": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "inference_mode": settings.INFERENCE_MODE,
        "model_format": settings.MODEL_FORMAT,
        "model_path": settings.MODEL_PATH,
        "inference_device": settings.INFERENCE_DEVICE,
        "confidence_threshold": settings.CONFIDENCE_THRESHOLD,
        "max_upload_size_mb": settings.MAX_UPLOAD_SIZE_MB,
        "allowed_image_extensions": settings.ALLOWED_IMAGE_EXTENSIONS,
        "allowed_video_extensions": settings.ALLOWED_VIDEO_EXTENSIONS,
        "storage_directory": str(settings.STORAGE_DIR),
        "database_backend": "SQLite (Migration Ready for PostgreSQL)",
        "hpc_ready": True,
    }


@router.post("")
def update_application_settings(payload: SettingsUpdateSchema):
    """Update runtime preferences. Sensitive credentials cannot be modified via API."""
    settings.CONFIDENCE_THRESHOLD = payload.confidence_threshold
    if payload.inference_mode in ("demo", "production"):
        settings.INFERENCE_MODE = payload.inference_mode
        # Invalidate factory cache so subsequent requests use the new engine mode
        reset_inference_engine()

    return {
        "message": "Preferences updated successfully.",
        "confidence_threshold": settings.CONFIDENCE_THRESHOLD,
        "inference_mode": settings.INFERENCE_MODE,
    }
