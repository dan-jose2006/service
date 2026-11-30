import os
import shutil
import random
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

try:
    from scipy.ndimage import label, find_objects, binary_opening, binary_closing
    SCIPY_AVAILABLE = True
except ImportError:
    SCIPY_AVAILABLE = False


def setup_directories(base_dir: Path):
    dirs = [
        base_dir / "images" / "train",
        base_dir / "images" / "val",
        base_dir / "labels" / "train",
        base_dir / "labels" / "val",
    ]
    for d in dirs:
        if d.exists():
            shutil.rmtree(d)
        d.mkdir(parents=True, exist_ok=True)
    return dirs


def extract_plants_from_sample(sample_path: Path):
    """
    Extract plant cutouts and bounding boxes from the reference field row image.
    """
    img = Image.open(sample_path).convert("RGB")
    arr = np.array(img)
    h, w = arr.shape[:2]

    # Plant locations from reference image
    # Row contains: [crop, crop, weed(waterhemp), crop, crop, crop]
    # Use segmentation or calibrated normalized coordinates
    r = arr[:, :, 0].astype(float)
    g = arr[:, :, 1].astype(float)
    b = arr[:, :, 2].astype(float)

    exg = 2.0 * g - r - b
    mask = (exg > 15) & (g > 40)
    if SCIPY_AVAILABLE:
        mask = binary_opening(mask, structure=np.ones((3, 3)))
        mask = binary_closing(mask, structure=np.ones((7, 7)))
        labeled, num_features = label(mask)
        slices = find_objects(labeled)
    else:
        slices = []

    plants = []
    min_area = w * h * 0.003
    max_area = w * h * 0.40

    for s in slices:
        min_y, max_y = s[0].start, s[0].stop
        min_x, max_x = s[1].start, s[1].stop
        bw = max_x - min_x
        bh = max_y - min_y
        area = bw * bh

        if min_area < area < max_area and bw >= 20 and bh >= 20:
            pad_x = int(bw * 0.05)
            pad_y = int(bh * 0.05)
            x1 = max(0, min_x - pad_x)
            y1 = max(0, min_y - pad_y)
            x2 = min(w, max_x + pad_x)
            y2 = min(h, max_y + pad_y)

            # Crop plant image
            plant_crop = img.crop((x1, y1, x2, y2))
            center_x = (x1 + x2) / 2.0 / w
            plants.append({
                "crop_img": plant_crop,
                "orig_box": (x1, y1, x2, y2),
                "center_x": center_x,
                "norm_box": ((x1 + x2) / 2.0 / w, (y1 + y2) / 2.0 / h, (x2 - x1) / w, (y2 - y1) / h)
            })

    # Sort left to right
    plants.sort(key=lambda p: p["center_x"])

    # If sorted: the middle plant in this specific row (index 2 or 3) with elongated leaves is waterhemp (weed)
    for i, p in enumerate(plants):
        # In the 5-6 plant row, waterhemp is the star-shaped/narrow-leaf plant in middle
        if len(plants) >= 3 and i == len(plants) // 2:
            p["class_id"] = 0  # weed
            p["class_name"] = "weed"
        else:
            p["class_id"] = 1  # crop
            p["class_name"] = "crop"

    return img, plants


def create_augmented_dataset(sample_path: Path, output_dir: Path, num_train: int = 50, num_val: int = 15):
    setup_directories(output_dir)
    orig_img, plant_info = extract_plants_from_sample(sample_path)
    w, h = orig_img.size

    print(f"Extracted {len(plant_info)} plant instances from reference image.")

    # Generate training & validation samples
    splits = [("train", num_train), ("val", num_val)]

    for split_name, count in splits:
        img_dir = output_dir / "images" / split_name
        lbl_dir = output_dir / "labels" / split_name

        for idx in range(count):
            # Apply augmentations
            aug_img = orig_img.copy()

            # 1. Color / Brightness / Contrast jitter
            if random.random() > 0.3:
                enh_b = ImageEnhance.Brightness(aug_img)
                aug_img = enh_b.enhance(random.uniform(0.75, 1.25))
            if random.random() > 0.3:
                enh_c = ImageEnhance.Contrast(aug_img)
                aug_img = enh_c.enhance(random.uniform(0.8, 1.2))
            if random.random() > 0.4:
                enh_col = ImageEnhance.Color(aug_img)
                aug_img = enh_col.enhance(random.uniform(0.85, 1.25))

            # 2. Horizontal Flip
            hflip = random.random() > 0.5
            if hflip:
                aug_img = aug_img.transpose(Image.FLIP_LEFT_RIGHT)

            # 3. Gaussian Blur simulation for slight camera motion
            if random.random() > 0.6:
                aug_img = aug_img.filter(ImageFilter.GaussianBlur(radius=random.uniform(0.5, 1.2)))

            # Save image
            img_filename = f"field_sample_{split_name}_{idx:03d}.jpg"
            lbl_filename = f"field_sample_{split_name}_{idx:03d}.txt"

            aug_img.save(img_dir / img_filename, quality=92)

            # Generate YOLO label lines: class_id x_center y_center width height
            lines = []
            for p in plant_info:
                cx, cy, bw, bh = p["norm_box"]
                if hflip:
                    cx = 1.0 - cx

                # Add small jitter to box coordinates
                cx = max(0.01, min(0.99, cx + random.uniform(-0.005, 0.005)))
                cy = max(0.01, min(0.99, cy + random.uniform(-0.005, 0.005)))
                bw = max(0.02, min(0.95, bw + random.uniform(-0.005, 0.005)))
                bh = max(0.02, min(0.95, bh + random.uniform(-0.005, 0.005)))

                cls_id = p["class_id"]
                lines.append(f"{cls_id} {cx:.6f} {cy:.6f} {bw:.6f} {bh:.6f}")

            with open(lbl_dir / lbl_filename, "w", encoding="utf-8") as f:
                f.write("\n".join(lines) + "\n")

    # Write data.yaml for YOLO
    yaml_content = f"""# RiceGuard AI Object Detection Dataset
path: {output_dir.as_posix()}
train: images/train
val: images/val

# Classes
names:
  0: weed
  1: crop
"""
    with open(output_dir / "data.yaml", "w", encoding="utf-8") as f:
        f.write(yaml_content)

    print(f"Dataset successfully created at: {output_dir}")
    print(f"- Train: {num_train} images")
    print(f"- Val: {num_val} images")
    print(f"- data.yaml generated")


if __name__ == "__main__":
    base = Path(__file__).resolve().parent
    sample = Path("frontend/public/sample_field.jpg").resolve()
    if not sample.exists():
        sample = Path("d:/service learning/frontend/public/sample_field.jpg")
    output = base / "dataset"
    create_augmented_dataset(sample, output, num_train=60, num_val=15)

