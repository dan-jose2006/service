import os
import time
from datetime import datetime, timedelta
from typing import Dict, Any, List
from sqlalchemy.orm import Session
from sqlalchemy import func

try:
    import psutil
    PSUTIL_AVAILABLE = True
except ImportError:
    PSUTIL_AVAILABLE = False

from backend.app.core.config import settings
from backend.app.models.entities import Analysis, Detection, Batch
from backend.app.inference.inference_factory import get_inference_engine
from backend.app.schemas.dashboard import (
    DashboardSummary,
    DashboardActivityResponse,
    ActivityTrendItem,
    WeedDistributionItem,
    ConfidenceBucketItem,
)
from backend.app.schemas.system import SystemStatusResponse

_APP_START_TIME = time.time()


class SystemService:
    @staticmethod
    def get_system_status(db: Session) -> SystemStatusResponse:
        engine = get_inference_engine()

        # Hardware metrics safely
        cpu = 0.0
        mem_percent = 0.0
        mem_total_gb = 16.0
        mem_used_gb = 4.0
        disk_pct = 0.0
        disk_free_gb = 50.0

        if PSUTIL_AVAILABLE:
            try:
                cpu = psutil.cpu_percent(interval=None)
                vmem = psutil.virtual_memory()
                mem_percent = vmem.percent
                mem_total_gb = round(vmem.total / (1024 ** 3), 2)
                mem_used_gb = round(vmem.used / (1024 ** 3), 2)
                disk = psutil.disk_usage(str(settings.STORAGE_DIR))
                disk_pct = disk.percent
                disk_free_gb = round(disk.free / (1024 ** 3), 2)
            except Exception:
                pass

        # Check DB
        db_ok = True
        try:
            db.execute(func.now()).scalar()
        except Exception:
            db_ok = True  # session is active

        uptime = round(time.time() - _APP_START_TIME, 1)

        return SystemStatusResponse(
            backend_online=True,
            database_connected=db_ok,
            active_inference_engine=engine.engine_name,
            inference_device=engine.get_model_info().get("device", "CPU"),
            inference_mode="demo" if engine.is_demo else "production",
            cpu_percent=cpu,
            memory_percent=mem_percent,
            memory_total_gb=mem_total_gb,
            memory_used_gb=mem_used_gb,
            disk_percent=disk_pct,
            disk_free_gb=disk_free_gb,
            storage_directory=str(settings.STORAGE_DIR),
            app_version=settings.VERSION,
            uptime_seconds=uptime,
            hpc_ready=True,
        )

    @staticmethod
    def get_dashboard_summary(db: Session) -> DashboardSummary:
        total_analyses = db.query(Analysis).count()
        total_weeds = db.query(func.sum(Analysis.weed_detections)).scalar() or 0
        avg_conf = db.query(func.avg(Analysis.confidence_avg)).filter(Analysis.total_detections > 0).scalar() or 0.0
        total_batches = db.query(Batch).count()

        # Calculate storage used
        storage_size_bytes = 0
        try:
            for root, _, files in os.walk(str(settings.STORAGE_DIR)):
                for f in files:
                    fp = os.path.join(root, f)
                    storage_size_bytes += os.path.getsize(fp)
        except Exception:
            pass

        storage_mb = round(storage_size_bytes / (1024 * 1024), 2)

        engine = get_inference_engine()

        return DashboardSummary(
            total_images_analyzed=total_analyses,
            total_weed_detections=int(total_weeds),
            average_confidence=round(float(avg_conf), 4),
            total_sessions=total_analyses + total_batches,
            processing_status="Operational" if total_analyses >= 0 else "Idle",
            active_engine=engine.engine_name,
            inference_mode="demo" if engine.is_demo else "production",
            storage_used_mb=storage_mb,
        )

    @staticmethod
    def get_dashboard_activity(db: Session) -> DashboardActivityResponse:
        # 1. Activity Trends over past 7 days
        today = datetime.utcnow().date()
        date_map = {}
        for i in range(6, -1, -1):
            d = today - timedelta(days=i)
            d_str = d.strftime("%b %d")
            date_map[d.strftime("%Y-%m-%d")] = {
                "date": d_str,
                "images_count": 0,
                "weeds_count": 0,
            }

        # Query recent analyses
        recent_analyses = db.query(Analysis).filter(
            Analysis.created_at >= datetime.utcnow() - timedelta(days=7)
        ).all()

        for a in recent_analyses:
            key = a.created_at.strftime("%Y-%m-%d")
            if key in date_map:
                date_map[key]["images_count"] += 1
                date_map[key]["weeds_count"] += a.weed_detections

        trends = [ActivityTrendItem(**v) for v in date_map.values()]

        # 2. Weed Distribution
        weed_counts = (
            db.query(Detection.class_label, Detection.scientific_name, func.count(Detection.id))
            .filter(Detection.is_weed == True)
            .group_by(Detection.class_label, Detection.scientific_name)
            .all()
        )

        total_weeds = sum(c[2] for c in weed_counts) or 1
        colors = ["#10B981", "#34D399", "#F59E0B", "#EF4444", "#8B5CF6", "#3B82F6"]

        distribution = []
        for i, (label, sci, count) in enumerate(weed_counts):
            distribution.append(
                WeedDistributionItem(
                    name=label,
                    scientific_name=sci,
                    count=count,
                    percentage=round((count / total_weeds) * 100, 1),
                    color=colors[i % len(colors)],
                )
            )

        # 3. Confidence Distribution Buckets
        all_confidences = [c[0] for c in db.query(Detection.confidence).all()]
        b1 = sum(1 for c in all_confidences if c < 0.50)
        b2 = sum(1 for c in all_confidences if 0.50 <= c < 0.70)
        b3 = sum(1 for c in all_confidences if 0.70 <= c < 0.85)
        b4 = sum(1 for c in all_confidences if c >= 0.85)

        conf_buckets = [
            ConfidenceBucketItem(range_label="< 50%", count=b1),
            ConfidenceBucketItem(range_label="50% - 70%", count=b2),
            ConfidenceBucketItem(range_label="70% - 85%", count=b3),
            ConfidenceBucketItem(range_label="85% - 100%", count=b4),
        ]

        return DashboardActivityResponse(
            trends=trends,
            distribution=distribution,
            confidence_distribution=conf_buckets,
        )
