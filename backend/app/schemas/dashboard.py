from typing import List, Optional
from pydantic import BaseModel


class DashboardSummary(BaseModel):
    total_images_analyzed: int
    total_weed_detections: int
    average_confidence: float
    total_sessions: int
    processing_status: str
    active_engine: str
    inference_mode: str
    storage_used_mb: float


class ActivityTrendItem(BaseModel):
    date: str
    images_count: int
    weeds_count: int


class WeedDistributionItem(BaseModel):
    name: str
    scientific_name: Optional[str] = None
    count: int
    percentage: float
    color: Optional[str] = None


class ConfidenceBucketItem(BaseModel):
    range_label: str
    count: int


class DashboardActivityResponse(BaseModel):
    trends: List[ActivityTrendItem]
    distribution: List[WeedDistributionItem]
    confidence_distribution: List[ConfidenceBucketItem]
