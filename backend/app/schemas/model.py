from typing import List, Optional
from pydantic import BaseModel


class ClassMetadata(BaseModel):
    class_id: Optional[int] = None
    raw_name: Optional[str] = None
    name: str
    scientific_name: str
    type: str  # 'crop', 'grass', 'sedge', 'broadleaf', 'fern'
    severity: str  # 'high', 'medium', 'low'
    is_weed: bool = True


class ValidationTelemetry(BaseModel):
    platform: Optional[str] = None
    dataset_size: Optional[int] = None
    model_architecture: Optional[str] = None
    input_resolution: Optional[str] = None
    num_classes: Optional[int] = None
    mAP50: Optional[float] = None
    mAP50_95: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None


class ModelInfoResponse(BaseModel):
    engine_name: str
    model_name: str
    model_status: str  # 'Active', 'Not Connected', 'Loaded'
    model_format: str  # 'simulated', 'onnx', 'pytorch'
    model_path: str
    is_connected: bool
    device: str
    cuda_available: bool
    input_dimensions: str
    confidence_threshold: float
    inference_mode: str
    supported_classes: List[ClassMetadata]
    training_metrics: Optional[ValidationTelemetry] = None
    hpc_compatible: bool
    notes: str
