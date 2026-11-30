from fastapi import APIRouter
from backend.app.schemas.system import HealthResponse
from backend.app.core.config import settings

router = APIRouter()


@router.get("/health", response_model=HealthResponse, tags=["Health"])
def get_health():
    """Health check endpoint for container probes and load balancers."""
    return HealthResponse(
        status="ok",
        app=settings.PROJECT_NAME,
        version=settings.VERSION,
        mode=settings.INFERENCE_MODE,
    )
