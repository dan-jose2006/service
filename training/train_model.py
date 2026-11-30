import os
import sys
import time
from pathlib import Path

def train():
    try:
        from ultralytics import YOLO
    except ImportError:
        print("[ERROR] ultralytics is not installed. Run: pip install ultralytics")
        sys.exit(1)

    # Base paths
    root_dir = Path(__file__).resolve().parent.parent
    data_yaml = root_dir / "training" / "dataset" / "data.yaml"
    models_dir = root_dir / "storage" / "models"
    models_dir.mkdir(parents=True, exist_ok=True)

    if not data_yaml.exists():
        print(f"[INFO] Preparing dataset first...")
        from training.prepare_dataset import create_augmented_dataset
        sample = root_dir / "frontend" / "public" / "sample_field.jpg"
        output_ds = root_dir / "training" / "dataset"
        create_augmented_dataset(sample, output_ds, num_train=60, num_val=15)

    print("=" * 60)
    print(" RiceGuard AI — Deep Learning Weed Detection Model Trainer")
    print("=" * 60)
    print(f"Dataset: {data_yaml}")
    print(f"Device: CPU (Optimized for Intel Core i5-13500H)")
    print("Architecture: YOLOv8n (Nano — 3.2M params)")
    print("-" * 60)

    # Load pretrained YOLOv8 nano model
    model = YOLO("yolov8n.pt")

    # Train model
    start_time = time.time()
    results = model.train(
        data=str(data_yaml),
        epochs=10,
        imgsz=640,
        batch=8,
        workers=2,
        device="cpu",
        project=str(root_dir / "training" / "runs"),
        name="rice_weed_detector",
        exist_ok=True,
        verbose=True,
    )
    elapsed = time.time() - start_time

    # Save trained weights
    best_weights = root_dir / "training" / "runs" / "rice_weed_detector" / "weights" / "best.pt"
    target_weights = models_dir / "rice_weed_detector.pt"

    if best_weights.exists():
        import shutil
        shutil.copy(best_weights, target_weights)
        print(f"\n[SUCCESS] Trained PyTorch model saved to: {target_weights}")

        # Also export to ONNX for lightning-fast cross-platform inference
        print("\n[INFO] Exporting trained model to ONNX format...")
        try:
            trained_model = YOLO(str(target_weights))
            onnx_path = trained_model.export(format="onnx", imgsz=640, simplify=True)
            target_onnx = models_dir / "rice_weed_detector.onnx"
            if Path(onnx_path).exists() and Path(onnx_path) != target_onnx:
                shutil.copy(onnx_path, target_onnx)
            print(f"[SUCCESS] Exported ONNX model saved to: {target_onnx}")
        except Exception as e:
            print(f"[WARNING] ONNX export failed: {e}. PyTorch .pt model is ready.")
    else:
        print(f"[ERROR] Could not find weights at {best_weights}")

    print("=" * 60)
    print(f" Training complete in {elapsed:.1f} seconds!")
    print(f" Active model ready for RiceGuard AI Video and Photo detection!")
    print("=" * 60)


if __name__ == "__main__":
    train()
