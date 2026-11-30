from fastapi import APIRouter
from backend.app.api.endpoints import health, detection, dashboard, system, settings

api_router = APIRouter()

api_router.include_router(health.router)
api_router.include_router(dashboard.router)
api_router.include_router(detection.router)
api_router.include_router(system.router)
api_router.include_router(settings.router)
