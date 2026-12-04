import json
from pathlib import Path
import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from backend.app.main import app
from backend.app.core.config import BASE_DIR, settings
from backend.app.database.session import init_db
from backend.app.inference.inference_factory import get_inference_engine, reset_inference_engine
from backend.app.inference.onnx_engine import ONNXInferenceEngine
from backend.app.inference.pytorch_engine import PyTorchInferenceEngine

client = TestClient(app)


@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    init_db()
    reset_inference_engine()


def _sample_image_bytes() -> bytes:
    sample_path = BASE_DIR / "frontend" / "public" / "sample_field.jpg"
    if sample_path.exists():
        return sample_path.read_bytes()
    img = Image.new("RGB", (640, 480), color=(34, 139, 34))
    import io
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["app"] == "RiceGuard AI"
    assert data["mode"] == "production"


def test_system_status_endpoint():
    res = client.get("/api/system/status")
    assert res.status_code == 200
    data = res.json()
    assert data["backend_online"] is True
    assert data["database_connected"] is True
    assert data["inference_mode"] == "production"
    assert data["active_inference_engine"] == "ONNXInferenceEngine"
    assert "cpu_percent" in data


def test_model_info_endpoint_and_telemetry():
    res = client.get("/api/model/info")
    assert res.status_code == 200
    data = res.json()
    assert data["engine_name"] == "ONNXInferenceEngine"
    assert data["inference_mode"] == "production"
    assert data["model_format"] == "onnx"
    assert data["is_connected"] is True
    assert data["input_dimensions"] == "640x640"

    classes = data["supported_classes"]
    assert len(classes) == 12
    assert classes[0]["class_id"] == 0
    assert classes[0]["raw_name"] == "Oryza_sativa_Rice"
    assert classes[0]["is_weed"] is False
    for idx in range(1, 12):
        assert classes[idx]["class_id"] == idx
        assert classes[idx]["is_weed"] is True

    metrics_path = settings.MODELS_DIR / "training_metrics.json"
    expected_metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
    telemetry = data["training_metrics"]
    assert telemetry is not None
    assert telemetry["platform"] == expected_metrics["platform"]
    assert telemetry["dataset_size"] == expected_metrics["dataset_size"]
    assert telemetry["model_architecture"] == expected_metrics["model_architecture"]
    assert telemetry["num_classes"] == 12
    assert telemetry["mAP50"] == pytest.approx(expected_metrics["mAP50"])
    assert telemetry["mAP50_95"] == pytest.approx(expected_metrics["mAP50_95"])
    assert telemetry["precision"] == pytest.approx(expected_metrics["precision"])
    assert telemetry["recall"] == pytest.approx(expected_metrics["recall"])


def test_onnx_and_pytorch_12_class_engines():
    onnx_engine = ONNXInferenceEngine(model_path="storage/models/rice_weed_detector.onnx", device="cpu")
    pt_engine = PyTorchInferenceEngine(model_path="storage/models/rice_weed_detector.pt", device="cpu")

    assert onnx_engine.is_loaded is True
    assert pt_engine.is_loaded is True
    assert len(onnx_engine.classes) == 12
    assert len(pt_engine.classes) == 12
    assert onnx_engine.classes == pt_engine.classes
    assert onnx_engine.classes[0] == "Oryza_sativa_Rice"

    sample_path = BASE_DIR / "frontend" / "public" / "sample_field.jpg"
    img_np = np.array(Image.open(sample_path).convert("RGB"))
    onnx_dets, _ = onnx_engine.predict(img_np, confidence_threshold=0.30)
    pt_dets, _ = pt_engine.predict(img_np, confidence_threshold=0.30)

    assert len(onnx_dets) > 0
    assert len(pt_dets) > 0
    assert any(not d.is_weed and d.class_label == "Rice Crop" for d in onnx_dets)
    assert any(not d.is_weed and d.class_label == "Rice Crop" for d in pt_dets)

    # Verify wide image SAHI tiled inference & weed probability aggregation
    drone_imgs = sorted((BASE_DIR / "storage" / "uploads").glob("*_orig.png"))
    if drone_imgs:
        wide_np = np.array(Image.open(drone_imgs[-1]).convert("RGB"))
        wide_dets, _ = onnx_engine.predict(wide_np, confidence_threshold=0.20)
        assert len(wide_dets) > 5
        assert any(not d.is_weed for d in wide_dets)
        assert any(d.is_weed for d in wide_dets)


def test_dashboard_endpoints():
    res_summary = client.get("/api/dashboard/summary")
    assert res_summary.status_code == 200
    summary = res_summary.json()
    assert "total_images_analyzed" in summary
    assert "total_weed_detections" in summary
    assert summary["inference_mode"] == "production"

    res_activity = client.get("/api/dashboard/activity")
    assert res_activity.status_code == 200
    activity = res_activity.json()
    assert "trends" in activity
    assert "distribution" in activity
    assert "confidence_distribution" in activity


def test_image_live_batch_and_history_endpoints():
    img_bytes = _sample_image_bytes()

    # 1. Single Image Detection (Workspace 2)
    res_img = client.post(
        "/api/detection/analyze",
        files={"file": ("test_paddy.jpg", img_bytes, "image/jpeg")},
        data={"analysis_type": "image"},
    )
    assert res_img.status_code == 200
    img_data = res_img.json()
    assert img_data["filename"] == "test_paddy.jpg"
    assert img_data["status"] == "completed"
    assert img_data["inference_mode"] == "production"
    assert img_data["total_detections"] > 0
    assert img_data["annotated_url"] is not None
    img_id = img_data["id"]

    # 2. Live Capture Detection (Workspace 5)
    res_live = client.post(
        "/api/detection/analyze",
        files={"file": ("live_snap.jpg", img_bytes, "image/jpeg")},
        data={"confidence_threshold": 0.20, "analysis_type": "live"},
    )
    assert res_live.status_code == 200
    live_data = res_live.json()
    assert live_data["analysis_type"] == "live"
    assert live_data["inference_mode"] == "production"
    live_id = live_data["id"]

    # 3. Batch Survey Detection (Workspace 3)
    res_batch = client.post(
        "/api/detection/batch",
        files=[("files", ("batch_a.jpg", img_bytes, "image/jpeg"))],
        data={"batch_name": "Pytest_Batch", "confidence_threshold": 0.20},
    )
    assert res_batch.status_code == 200
    batch_data = res_batch.json()
    assert batch_data["status"] == "completed"
    assert batch_data["completed_files"] == 1
    batch_item_id = batch_data["items"][0]["id"]

    # 4. History Listing, Detail & Cleanup (Workspace 7)
    res_hist = client.get("/api/detection/history?search=test_paddy.jpg")
    assert res_hist.status_code == 200
    hist_data = res_hist.json()
    assert hist_data["total"] >= 1

    res_detail = client.get(f"/api/detection/history/{img_id}")
    assert res_detail.status_code == 200
    assert res_detail.json()["id"] == img_id

    for created_id in (img_id, live_id, batch_item_id):
        res_del = client.delete(f"/api/detection/history/{created_id}")
        assert res_del.status_code == 200


def test_video_analysis_endpoint(tmp_path: Path):
    import cv2

    video_path = tmp_path / "test_flyover.mp4"
    writer = cv2.VideoWriter(
        str(video_path), cv2.VideoWriter_fourcc(*"mp4v"), 10.0, (320, 240)
    )
    frame = np.full((240, 320, 3), (40, 120, 40), dtype=np.uint8)
    for _ in range(5):
        writer.write(frame)
    writer.release()

    with open(video_path, "rb") as vf:
        res = client.post(
            "/api/detection/video",
            files={"file": ("test_flyover.mp4", vf.read(), "video/mp4")},
            data={"max_frames": 3},
        )

    assert res.status_code == 200
    data = res.json()
    assert data["is_demo"] is False
    assert data["scanned_frames_count"] >= 1

    # Clean up video record & uploaded mp4
    analysis_id = data["analysis_id"]
    client.delete(f"/api/detection/history/{analysis_id}")
    vid_rel = data["video_url"].lstrip("/")
    vid_file = BASE_DIR / vid_rel
    if vid_file.exists():
        vid_file.unlink()


def test_settings_endpoints():
    res_get = client.get("/api/settings")
    assert res_get.status_code == 200
    s_data = res_get.json()
    assert s_data["inference_mode"] == "production"
    assert s_data["model_format"] == "onnx"
    assert s_data["model_path"] == "storage/models/rice_weed_detector.onnx"

    res_post = client.post(
        "/api/settings",
        json={
            "confidence_threshold": s_data["confidence_threshold"],
            "inference_mode": "production",
            "theme_preference": "dark",
        },
    )
    assert res_post.status_code == 200
    assert res_post.json()["inference_mode"] == "production"
    assert get_inference_engine().engine_name == "ONNXInferenceEngine"
