import os
from typing import List, Optional
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc

from backend.app.database.session import get_db
from backend.app.core.config import BASE_DIR, settings
from backend.app.models.entities import Analysis, Detection, Batch
from backend.app.schemas.analysis import AnalysisResponse, AnalysisListResponse
from backend.app.schemas.detection import DetectionItem, BoundingBox
from backend.app.services.image_service import ImageService
from backend.app.services.batch_service import BatchService
from backend.app.services.video_service import VideoService

router = APIRouter(prefix="/detection", tags=["Detection"])


def to_analysis_response(a: Analysis) -> AnalysisResponse:
    orig_url = f"/{a.original_path.replace(os.sep, '/')}"
    annotated_url = f"/{a.annotated_path.replace(os.sep, '/')}" if a.annotated_path else None

    detection_items = [
        DetectionItem(
            id=d.id,
            class_label=d.class_label,
            scientific_name=d.scientific_name,
            confidence=d.confidence,
            bbox=BoundingBox(
                x=d.bbox_x,
                y=d.bbox_y,
                width=d.bbox_width,
                height=d.bbox_height,
            ),
            is_weed=d.is_weed,
            severity_level=d.severity_level,
            area_ratio=d.area_ratio,
            metadata=d.metadata_json,
        )
        for d in a.detections
    ]

    return AnalysisResponse(
        id=a.id,
        filename=a.filename,
        original_url=orig_url,
        annotated_url=annotated_url,
        analysis_type=a.analysis_type,
        total_detections=a.total_detections,
        weed_detections=a.weed_detections,
        confidence_avg=a.confidence_avg,
        inference_mode=a.inference_mode,
        processing_time_ms=a.processing_time_ms,
        image_width=a.image_width,
        image_height=a.image_height,
        status=a.status,
        error_message=a.error_message,
        batch_id=a.batch_id,
        created_at=a.created_at,
        detections=detection_items,
    )


@router.post("/analyze", response_model=AnalysisResponse)
async def analyze_image(
    file: UploadFile = File(...),
    confidence_threshold: float = Form(0.20),
    analysis_type: str = Form("image"),
    db: Session = Depends(get_db)
):
    """
    Primary image analysis endpoint.
    Uploads an image, processes it through the active inference engine,
    stores bounding boxes, and returns the annotated image and weed detections.
    """
    ImageService.validate_image_file(file)
    contents = await file.read()

    analysis = ImageService.process_image(
        image_bytes=contents,
        filename=file.filename or "upload.jpg",
        db=db,
        analysis_type=analysis_type,
        confidence_threshold=confidence_threshold,
    )

    return to_analysis_response(analysis)


@router.post("/batch")
async def analyze_batch(
    files: List[UploadFile] = File(...),
    batch_name: Optional[str] = Form(None),
    confidence_threshold: float = Form(0.20),
    db: Session = Depends(get_db)
):
    """
    Batch image analysis endpoint.
    Accepts multiple rice field images and processes them in a batch queue.
    """
    if not files:
        raise HTTPException(status_code=400, detail="No files uploaded.")

    batch = BatchService.create_batch(
        name=batch_name or f"Field_Batch_{len(files)}_Images",
        total_files=len(files),
        db=db
    )

    completed_analyses = []
    for f in files:
        try:
            ImageService.validate_image_file(f)
            data = await f.read()
            analysis = ImageService.process_image(
                image_bytes=data,
                filename=f.filename or "batch_item.jpg",
                db=db,
                analysis_type="batch",
                batch_id=batch.id,
                confidence_threshold=confidence_threshold
            )
            batch.completed_files += 1
            completed_analyses.append(to_analysis_response(analysis))
        except Exception as e:
            batch.failed_files += 1
        finally:
            db.commit()

    batch.status = "completed" if batch.failed_files == 0 else "partial"
    db.commit()
    db.refresh(batch)

    return {
        "batch_id": batch.id,
        "name": batch.name,
        "total_files": batch.total_files,
        "completed_files": batch.completed_files,
        "failed_files": batch.failed_files,
        "status": batch.status,
        "items": completed_analyses,
    }


@router.post("/video")
async def analyze_video(
    file: UploadFile = File(...),
    max_frames: int = Form(12),
    db: Session = Depends(get_db)
):
    """
    Video analysis endpoint.
    Extracts keyframes from uploaded agricultural video, performs inference,
    and returns a detection timeline and highlighted poster.
    """
    result = VideoService.process_video(file=file, db=db, max_sampled_frames=max_frames)
    return result


@router.get("/history", response_model=AnalysisListResponse)
def get_detection_history(
    search: Optional[str] = Query(None),
    analysis_type: Optional[str] = Query(None),
    inference_mode: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """
    Retrieve searchable, filterable history of past detections.
    """
    query = db.query(Analysis)

    if search:
        query = query.filter(Analysis.filename.ilike(f"%{search}%"))

    if analysis_type and analysis_type != "all":
        query = query.filter(Analysis.analysis_type == analysis_type)

    if inference_mode and inference_mode != "all":
        query = query.filter(Analysis.inference_mode == inference_mode)

    total = query.count()
    items = (
        query.order_by(desc(Analysis.created_at))
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    pages = (total + limit - 1) // limit if total > 0 else 1

    return AnalysisListResponse(
        items=[to_analysis_response(a) for a in items],
        total=total,
        page=page,
        limit=limit,
        pages=pages,
    )


@router.get("/history/{analysis_id}", response_model=AnalysisResponse)
def get_analysis_detail(analysis_id: int, db: Session = Depends(get_db)):
    """Retrieve full details of a specific analysis record."""
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    return to_analysis_response(analysis)


@router.delete("/history/{analysis_id}")
def delete_analysis(analysis_id: int, db: Session = Depends(get_db)):
    """Delete an analysis record and its corresponding stored images."""
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis record not found.")

    # Safely remove files from disk if present
    for path_str in [analysis.original_path, analysis.annotated_path]:
        if path_str:
            full_p = BASE_DIR / path_str
            if full_p.exists() and full_p.is_file():
                try:
                    full_p.unlink()
                except Exception:
                    pass

    db.delete(analysis)
    db.commit()
    return {"message": f"Analysis #{analysis_id} deleted successfully."}
