import io
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from backend.app.main import app
from backend.app.database.session import init_db

client = TestClient(app)


@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    init_db()


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["app"] == "RiceGuard AI"


def test_system_status_endpoint():
    res = client.get("/api/system/status")
    assert res.status_code == 200
    data = res.json()
    assert data["backend_online"] is True
    assert data["database_connected"] is True
    assert "cpu_percent" in data


def test_model_info_endpoint():
    res = client.get("/api/model/info")
    assert res.status_code == 200
    data = res.json()
    assert data["engine_name"] == "DemoInferenceEngine"
    assert data["inference_mode"] == "demo"
    assert len(data["supported_classes"]) > 0


def test_dashboard_summary_endpoint():
    res = client.get("/api/dashboard/summary")
    assert res.status_code == 200
    data = res.json()
    assert "total_images_analyzed" in data
    assert "total_weed_detections" in data


def test_dashboard_activity_endpoint():
    res = client.get("/api/dashboard/activity")
    assert res.status_code == 200
    data = res.json()
    assert "trends" in data
    assert "distribution" in data


def test_image_analysis_pipeline():
    # Create synthetic test image
    img = Image.new("RGB", (320, 240), color=(34, 139, 34))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    buf.seek(0)

    response = client.post(
        "/api/detection/analyze",
        files={"file": ("test_paddy.jpg", buf, "image/jpeg")},
        data={"confidence_threshold": 0.40, "analysis_type": "image"}
    )

    assert response.status_code == 200
    data = response.json()
    assert data["filename"] == "test_paddy.jpg"
    assert data["status"] == "completed"
    assert data["total_detections"] > 0
    assert len(data["detections"]) > 0
    assert data["annotated_url"] is not None
    assert data["inference_mode"] == "demo"

