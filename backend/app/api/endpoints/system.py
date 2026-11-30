from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.database.session import get_db
from backend.app.schemas.system import SystemStatusResponse
from backend.app.schemas.model import ModelInfoResponse
from backend.app.services.system_service import SystemService
from backend.app.inference.inference_factory import get_inference_engine

router = APIRouter(tags=["System & Model"])


@router.get("/system/status", response_model=SystemStatusResponse)
def get_system_status(db: Session = Depends(get_db)):
    """Return live system resource monitoring and backend metrics."""
    return SystemService.get_system_status(db)


@router.get("/model/info", response_model=ModelInfoResponse)
def get_model_information():
    """Return operational metadata about active inference engine, model path, and class labels."""
    engine = get_inference_engine()
    info = engine.get_model_info()
    return ModelInfoResponse(**info)
