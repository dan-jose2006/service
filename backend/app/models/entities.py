from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.app.database.session import Base


class Batch(Base):
    __tablename__ = "batches"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    total_files = Column(Integer, default=0)
    completed_files = Column(Integer, default=0)
    failed_files = Column(Integer, default=0)
    status = Column(String(50), default="processing")  # 'processing', 'completed', 'failed'
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    analyses = relationship("Analysis", back_populates="batch", cascade="all, delete-orphan")


class Analysis(Base):
    __tablename__ = "analyses"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    original_path = Column(String(512), nullable=False)
    annotated_path = Column(String(512), nullable=True)
    analysis_type = Column(String(50), default="image")  # 'image', 'batch', 'video', 'live'
    total_detections = Column(Integer, default=0)
    weed_detections = Column(Integer, default=0)
    confidence_avg = Column(Float, default=0.0)
    inference_mode = Column(String(50), default="demo")  # 'demo' or 'production'
    processing_time_ms = Column(Float, default=0.0)
    image_width = Column(Integer, default=0)
    image_height = Column(Integer, default=0)
    status = Column(String(50), default="completed")  # 'processing', 'completed', 'failed'
    error_message = Column(Text, nullable=True)
    batch_id = Column(Integer, ForeignKey("batches.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    batch = relationship("Batch", back_populates="analyses")
    detections = relationship("Detection", back_populates="analysis", cascade="all, delete-orphan")


class Detection(Base):
    __tablename__ = "detections"

    id = Column(Integer, primary_key=True, index=True)
    analysis_id = Column(Integer, ForeignKey("analyses.id", ondelete="CASCADE"), nullable=False)
    class_label = Column(String(100), nullable=False)
    scientific_name = Column(String(150), nullable=True)
    confidence = Column(Float, nullable=False)
    # Bounding box coordinates normalized (0.0 to 1.0)
    bbox_x = Column(Float, nullable=False)
    bbox_y = Column(Float, nullable=False)
    bbox_width = Column(Float, nullable=False)
    bbox_height = Column(Float, nullable=False)
    area_ratio = Column(Float, default=0.0)
    is_weed = Column(Boolean, default=True)
    severity_level = Column(String(50), default="medium")  # 'low', 'medium', 'high'
    metadata_json = Column(Text, nullable=True)

    analysis = relationship("Analysis", back_populates="detections")


class SystemMetric(Base):
    __tablename__ = "system_metrics"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    cpu_percent = Column(Float, default=0.0)
    memory_percent = Column(Float, default=0.0)
    disk_percent = Column(Float, default=0.0)
    active_engine = Column(String(50), default="demo")
