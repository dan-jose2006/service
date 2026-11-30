from typing import Optional
from pydantic import BaseModel


class SystemStatusResponse(BaseModel):
    backend_online: bool = True
    database_connected: bool = True
    active_inference_engine: str
    inference_device: str
    inference_mode: str
    cpu_percent: float
    memory_percent: float
    memory_total_gb: float
    memory_used_gb: float
    disk_percent: float
    disk_free_gb: float
    storage_directory: str
    app_version: str
    uptime_seconds: float
    hpc_ready: bool = True


class HealthResponse(BaseModel):
    status: str = "ok"
    app: str = "RiceGuard AI"
    version: str = "1.0.0"
    mode: str = "demo"
