from typing import List, Optional
from pydantic import BaseModel


class ClassMetadata(BaseModel):
    name: str
    scientific_name: str
    type: str  # 'grass', 'sedge', 'broadleaf'
    severity: str  # 'high', 'medium', 'low'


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
    hpc_compatible: bool
    notes: str
