from typing import List, Optional
from pydantic import BaseModel, Field


class BoundingBox(BaseModel):
    x: float = Field(..., description="Normalized X coordinate of top-left corner (0.0 to 1.0)")
    y: float = Field(..., description="Normalized Y coordinate of top-left corner (0.0 to 1.0)")
    width: float = Field(..., description="Normalized width (0.0 to 1.0)")
    height: float = Field(..., description="Normalized height (0.0 to 1.0)")


class DetectionItem(BaseModel):
    id: Optional[int] = None
    class_label: str
    scientific_name: Optional[str] = None
    confidence: float
    bbox: BoundingBox
    is_weed: bool = True
    severity_level: str = "medium"  # 'low', 'medium', 'high'
    area_ratio: Optional[float] = None
    metadata: Optional[str] = None


class InferenceOutput(BaseModel):
    total_objects: int
    weed_count: int
    crop_count: int = 0
    avg_confidence: float
    detections: List[DetectionItem]
    processing_time_ms: float
    inference_mode: str
    is_demo: bool = True
    image_width: int
    image_height: int
    annotated_filename: Optional[str] = None
    annotated_url: Optional[str] = None
    notes: Optional[str] = None
