import datetime
from typing import List
from fastapi import UploadFile
from sqlalchemy.orm import Session

from backend.app.models.entities import Batch, Analysis
from backend.app.services.image_service import ImageService


class BatchService:
    @staticmethod
    def create_batch(name: str, total_files: int, db: Session) -> Batch:
        batch = Batch(
            name=name or f"Batch_{datetime.datetime.utcnow().strftime('%Y%m%d_%H%M%S')}",
            total_files=total_files,
            completed_files=0,
            failed_files=0,
            status="processing",
        )
        db.add(batch)
        db.commit()
        db.refresh(batch)
        return batch

    @classmethod
    def process_batch_files(
        cls,
        files: List[UploadFile],
        batch_id: int,
        db: Session
    ) -> Batch:
        batch = db.query(Batch).filter(Batch.id == batch_id).first()
        if not batch:
            raise ValueError(f"Batch with id {batch_id} not found.")

        for file in files:
            try:
                ImageService.validate_image_file(file)
                contents = file.file.read()
                ImageService.process_image(
                    image_bytes=contents,
                    filename=file.filename or "unknown.jpg",
                    db=db,
                    analysis_type="batch",
                    batch_id=batch_id,
                )
                batch.completed_files += 1
            except Exception as e:
                batch.failed_files += 1
            finally:
                db.commit()

        batch.status = "completed" if batch.failed_files == 0 else "partial"
        batch.completed_at = datetime.datetime.utcnow()
        db.commit()
        db.refresh(batch)
        return batch
