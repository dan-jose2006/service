from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.database.session import get_db
from backend.app.schemas.dashboard import DashboardSummary, DashboardActivityResponse
from backend.app.services.system_service import SystemService

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def get_dashboard_summary(db: Session = Depends(get_db)):
    """Return platform overview summary metrics based on actual database records."""
    return SystemService.get_dashboard_summary(db)


@router.get("/activity", response_model=DashboardActivityResponse)
def get_dashboard_activity(db: Session = Depends(get_db)):
    """Return historical trend graphs, weed distribution, and confidence buckets."""
    return SystemService.get_dashboard_activity(db)
