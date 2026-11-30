from pathlib import Path
import numpy as np
from PIL import Image
from backend.app.inference.pytorch_engine import PyTorchInferenceEngine

def main():
    model_path = "storage/models/rice_weed_detector.pt"
    print(f"[TEST] Loading model from: {model_path}")
    engine = PyTorchInferenceEngine(model_path=model_path, device="cpu")
    print(f"[TEST] Engine loaded: {engine.is_loaded}")
    print(f"[TEST] Model info: {engine.get_model_info()}")

    sample_img_path = Path("frontend/public/sample_field.jpg")
    img_pil = Image.open(sample_img_path).convert("RGB")
    img_np = np.array(img_pil)

    detections, elapsed_ms = engine.predict(img_np, confidence_threshold=0.30)
    print(f"\n[TEST] Prediction completed in {elapsed_ms} ms")
    print(f"[TEST] Detections count: {len(detections)}")

    for i, d in enumerate(detections):
        print(f"  Det {i+1}: {d.class_label} (is_weed={d.is_weed}, conf={d.confidence:.2f}) bbox=({d.bbox.x}, {d.bbox.y}, {d.bbox.width}, {d.bbox.height})")

    annotated = engine.annotate(img_np, detections)
    out_path = Path("storage/processed/test_dl_annotated.jpg")
    Image.fromarray(annotated).save(out_path)
    print(f"\n[TEST] Saved annotated test image to: {out_path}")

if __name__ == "__main__":
    main()

