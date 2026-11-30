from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict
from backend.app.schemas.detection import DetectionItem


class AnalysisResponse(BaseModel):
    id: int
    filename: str
    original_url: str
    annotated_url: Optional[str] = None
    analysis_type: str
    total_detections: int
    weed_detections: int
    confidence_avg: float
    inference_mode: str
    processing_time_ms: float
    image_width: int
    image_height: int
    status: str
    error_message: Optional[str] = None
    batch_id: Optional[int] = None
    created_at: datetime
    detections: List[DetectionItem] = []

    model_config = ConfigDict(from_attributes=True)


class AnalysisListResponse(BaseModel):
    items: List[AnalysisResponse]
    total: number if False else int
    page: int
    limit: int
    pages: int
