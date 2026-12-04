import os
import uuid
import time
import io
from pathlib import Path
from typing import Tuple, List, Optional
import numpy as np
from PIL import Image
from fastapi import UploadFile, HTTPException
from sqlalchemy.orm import Session

try:
    import cv2
    CV2_AVAILABLE = True
except ImportError:
    CV2_AVAILABLE = False

from backend.app.core.config import settings
from backend.app.models.entities import Analysis, Detection
from backend.app.schemas.detection import DetectionItem, BoundingBox
from backend.app.inference.inference_factory import get_inference_engine


class ImageService:
    @staticmethod
    def validate_image_file(file: UploadFile):
        ext = file.filename.split(".")[-1].lower() if file.filename else ""
        if ext not in settings.ALLOWED_IMAGE_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported image file format '{ext}'. Allowed formats: {', '.join(settings.ALLOWED_IMAGE_EXTENSIONS)}",
            )

    @classmethod
    def process_image(
        cls,
        image_bytes: bytes,
        filename: str,
        db: Session,
        analysis_type: str = "image",
        batch_id: Optional[int] = None,
        confidence_threshold: float = 0.20,
    ) -> Analysis:
        # 1. Decode image via PIL (robust across all platforms)
        try:
            pil_img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
            w, h = pil_img.size
            img_np = np.array(pil_img)
        except Exception:
            raise HTTPException(
                status_code=400,
                detail="Could not decode image file. Please ensure it is a valid JPG, PNG, or WEBP image."
            )

        # 2. Save original image to storage/uploads
        ext = filename.split(".")[-1].lower() if "." in filename else "jpg"
        unique_stem = f"{int(time.time())}_{uuid.uuid4().hex[:8]}"
        orig_filename = f"{unique_stem}_orig.{ext}"
        orig_path = settings.UPLOAD_DIR / orig_filename
        pil_img.save(orig_path, quality=95)

        # 3. Run Inference through Engine
        engine = get_inference_engine()
        try:
            detections, proc_ms = engine.predict(img_np, confidence_threshold=confidence_threshold)
            status = "completed"
            err_msg = None
        except Exception as e:
            detections = []
            proc_ms = 0.0
            status = "failed"
            err_msg = str(e)

        # 4. Generate Annotations
        annotated_filename = f"{unique_stem}_annotated.jpg"
        annotated_path = settings.PROCESSED_DIR / annotated_filename

        if status == "completed":
            annotated_np = engine.annotate(img_np, detections)
            annotated_pil = Image.fromarray(annotated_np)
            annotated_pil.save(annotated_path, quality=95)
        else:
            pil_img.save(annotated_path, quality=90)

        # 5. Calculate metrics
        weed_count = sum(1 for d in detections if d.is_weed)
        avg_conf = (
            sum(d.confidence for d in detections) / len(detections)
            if detections
            else 0.0
        )

        # 6. Persist to Database
        analysis = Analysis(
            filename=filename,
            original_path=f"storage/uploads/{orig_filename}",
            annotated_path=f"storage/processed/{annotated_filename}",
            analysis_type=analysis_type,
            total_detections=len(detections),
            weed_detections=weed_count,
            confidence_avg=round(avg_conf, 4),
            inference_mode="demo" if engine.is_demo else "production",
            processing_time_ms=proc_ms,
            image_width=w,
            image_height=h,
            status=status,
            error_message=err_msg,
            batch_id=batch_id,
        )
        db.add(analysis)
        db.flush()

        for det in detections:
            d_entity = Detection(
                analysis_id=analysis.id,
                class_label=det.class_label,
                scientific_name=det.scientific_name,
                confidence=det.confidence,
                bbox_x=det.bbox.x,
                bbox_y=det.bbox.y,
                bbox_width=det.bbox.width,
                bbox_height=det.bbox.height,
                area_ratio=det.area_ratio or 0.0,
                is_weed=det.is_weed,
                severity_level=det.severity_level,
                metadata_json=det.metadata,
            )
            db.add(d_entity)

        db.commit()
        db.refresh(analysis)
        return analysis
