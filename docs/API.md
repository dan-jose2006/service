# RiceGuard AI — REST API Documentation

The RiceGuard AI backend exposes an interactive OpenAPI (Swagger) interface at:
`http://localhost:8000/docs`

---

## Base Endpoints

### 1. Health Probe
- **Endpoint**: `GET /api/health`
- **Description**: Returns basic application availability and mode.
- **Response `200 OK`**:
```json
{
  "status": "ok",
  "app": "RiceGuard AI",
  "version": "1.0.0",
  "mode": "demo"
}
```

---

## Detection Endpoints

### 2. Single Image Analysis
- **Endpoint**: `POST /api/detection/analyze`
- **Content-Type**: `multipart/form-data`
- **Parameters**:
  - `file` (File, required): Image file (JPG, PNG, WEBP).
  - `confidence_threshold` (Float, optional, default: 0.40): Score threshold (0.10 to 0.95).
  - `analysis_type` (String, optional, default: "image"): "image" | "live".
- **Response `200 OK`**:
```json
{
  "id": 1,
  "filename": "rice_paddy.jpg",
  "original_url": "/storage/uploads/1700000000_abcd1234_rice_paddy.jpg",
  "annotated_url": "/storage/processed/1700000000_abcd1234_annotated.jpg",
  "analysis_type": "image",
  "total_detections": 3,
  "weed_detections": 3,
  "confidence_avg": 0.8842,
  "inference_mode": "demo",
  "processing_time_ms": 68.4,
  "image_width": 1280,
  "image_height": 720,
  "status": "completed",
  "detections": [
    {
      "class_label": "Barnyard Grass",
      "scientific_name": "Echinochloa crus-galli",
      "confidence": 0.924,
      "bbox": {
        "x": 0.22,
        "y": 0.35,
        "width": 0.18,
        "height": 0.22
      },
      "is_weed": true,
      "severity_level": "high"
    }
  ]
}
```

### 3. Batch Analysis
- **Endpoint**: `POST /api/detection/batch`
- **Content-Type**: `multipart/form-data`
- **Parameters**:
  - `files` (List[File], required): Array of image files.
  - `batch_name` (String, optional): Name of survey batch.
  - `confidence_threshold` (Float, optional, default: 0.40).
- **Response `200 OK`**:
```json
{
  "batch_id": 1,
  "name": "Field_Plot_Survey",
  "total_files": 5,
  "completed_files": 5,
  "failed_files": 0,
  "status": "completed",
  "items": [...]
}
```

### 4. Video Stream Keyframing
- **Endpoint**: `POST /api/detection/video`
- **Content-Type**: `multipart/form-data`
- **Parameters**:
  - `file` (File, required): Video file (MP4, AVI, MOV).
  - `max_frames` (Int, optional, default: 12): Sampled keyframe count.
- **Response `200 OK`**:
```json
{
  "analysis_id": 2,
  "filename": "drone_flyover.mp4",
  "video_url": "/storage/uploads/video_xxx.mp4",
  "keyframe_annotated_url": "/storage/processed/video_xxx_keyframe.jpg",
  "duration_sec": 14.5,
  "total_weed_detections": 18,
  "scanned_frames_count": 12,
  "frames": [...]
}
```

### 5. Detection History Query
- **Endpoint**: `GET /api/detection/history`
- **Query Parameters**:
  - `search` (string, optional)
  - `analysis_type` (string, optional: "image", "batch", "video", "live")
  - `inference_mode` (string, optional: "demo", "production")
  - `page` (int, default: 1)
  - `limit` (int, default: 10)

### 6. Delete History Record
- **Endpoint**: `DELETE /api/detection/history/{id}`
- **Description**: Removes the database record and deletes associated original and annotated image files from disk.

---

## System & Telemetry Endpoints

### 7. Live System Status
- **Endpoint**: `GET /api/system/status`
- **Response `200 OK`**: CPU percent, RAM memory usage in GB, free disk space in GB, backend status, uptime.

### 8. Model Metadata
- **Endpoint**: `GET /api/model/info`
- **Response `200 OK`**: Active inference engine, model format, device provider, supported botanical classes list.

