import json
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
import numpy as np

try:
    import cv2
    CV2_AVAILABLE = True
except ImportError:
    cv2 = None
    CV2_AVAILABLE = False

try:
    import yaml
    YAML_AVAILABLE = True
except ImportError:
    yaml = None
    YAML_AVAILABLE = False

from backend.app.core.config import BASE_DIR, settings
from backend.app.schemas.detection import BoundingBox, DetectionItem

# Canonical 12-class botanical catalog matching storage/models/data.yaml
BOTANICAL_SPECIES_CATALOG: Dict[str, Dict[str, Any]] = {
    "Oryza_sativa_Rice": {
        "class_id": 0,
        "name": "Rice Crop",
        "scientific_name": "Oryza sativa",
        "type": "crop",
        "severity": "low",
        "is_weed": False,
    },
    "Alternanthera_philoxeroide": {
        "class_id": 1,
        "name": "Alligator Weed",
        "scientific_name": "Alternanthera philoxeroides",
        "type": "broadleaf",
        "severity": "high",
        "is_weed": True,
    },
    "Centella_asiatica": {
        "class_id": 2,
        "name": "Asiatic Pennywort",
        "scientific_name": "Centella asiatica",
        "type": "broadleaf",
        "severity": "medium",
        "is_weed": True,
    },
    "Commelina_benghalensis": {
        "class_id": 3,
        "name": "Tropical Spiderwort",
        "scientific_name": "Commelina benghalensis",
        "type": "broadleaf",
        "severity": "high",
        "is_weed": True,
    },
    "Cyperus_ochraceus": {
        "class_id": 4,
        "name": "Pond Flat Sedge",
        "scientific_name": "Cyperus ochraceus",
        "type": "sedge",
        "severity": "high",
        "is_weed": True,
    },
    "Fimbristylis_littoralis": {
        "class_id": 5,
        "name": "Globe Fringerush",
        "scientific_name": "Fimbristylis littoralis",
        "type": "sedge",
        "severity": "high",
        "is_weed": True,
    },
    "Ipomoea_aquatic": {
        "class_id": 6,
        "name": "Water Spinach",
        "scientific_name": "Ipomoea aquatica",
        "type": "broadleaf",
        "severity": "medium",
        "is_weed": True,
    },
    "Marsilea_minuta": {
        "class_id": 7,
        "name": "Dwarf Waterclover",
        "scientific_name": "Marsilea minuta",
        "type": "fern",
        "severity": "medium",
        "is_weed": True,
    },
    "Panicum_repens": {
        "class_id": 8,
        "name": "Torpedograss",
        "scientific_name": "Panicum repens",
        "type": "grass",
        "severity": "high",
        "is_weed": True,
    },
    "Paspalum_scrobiculatum": {
        "class_id": 9,
        "name": "Kodo Millet",
        "scientific_name": "Paspalum scrobiculatum",
        "type": "grass",
        "severity": "high",
        "is_weed": True,
    },
    "Pteris_vittata": {
        "class_id": 10,
        "name": "Chinese Brake Fern",
        "scientific_name": "Pteris vittata",
        "type": "fern",
        "severity": "medium",
        "is_weed": True,
    },
    "Synedrella_nodiflora": {
        "class_id": 11,
        "name": "Cinderella Weed",
        "scientific_name": "Synedrella nodiflora",
        "type": "broadleaf",
        "severity": "medium",
        "is_weed": True,
    },
}

DEFAULT_CLASS_NAMES: Dict[int, str] = {
    meta["class_id"]: raw_name for raw_name, meta in BOTANICAL_SPECIES_CATALOG.items()
}


def resolve_model_dir(model_path: Optional[str] = None) -> Path:
    """Resolve the directory containing model weights, data.yaml, and training_metrics.json."""
    if model_path:
        candidate = Path(model_path)
        if not candidate.is_absolute():
            candidate = BASE_DIR / candidate
        if candidate.parent.exists():
            return candidate.parent
    return settings.MODELS_DIR


def load_training_metrics(model_path: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """Load validation telemetry from training_metrics.json if present."""
    model_dir = resolve_model_dir(model_path)
    metrics_path = model_dir / "training_metrics.json"
    if not metrics_path.exists():
        metrics_path = settings.MODELS_DIR / "training_metrics.json"
    if not metrics_path.exists():
        return None
    try:
        with open(metrics_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, dict) else None
    except Exception:
        return None


def load_class_map(
    model_path: Optional[str] = None,
    model_names: Optional[Dict[int, str]] = None,
) -> Dict[int, str]:
    """
    Build an ordered {class_id: raw_name} mapping from data.yaml,
    training_metrics.json, embedded model names, or canonical defaults.
    """
    model_dir = resolve_model_dir(model_path)
    yaml_path = model_dir / "data.yaml"
    if not yaml_path.exists():
        yaml_path = settings.MODELS_DIR / "data.yaml"

    if YAML_AVAILABLE and yaml is not None and yaml_path.exists():
        try:
            with open(yaml_path, "r", encoding="utf-8") as f:
                data = yaml.safe_load(f) or {}
            names = data.get("names")
            if isinstance(names, dict) and names:
                return {int(k): str(v) for k, v in sorted(names.items(), key=lambda kv: int(kv[0]))}
            if isinstance(names, list) and names:
                return {idx: str(name) for idx, name in enumerate(names)}
        except Exception:
            pass

    metrics = load_training_metrics(model_path)
    if metrics and isinstance(metrics.get("class_names"), dict):
        return {
            int(k): str(v)
            for k, v in sorted(metrics["class_names"].items(), key=lambda kv: int(kv[0]))
        }

    if model_names:
        return {int(k): str(v) for k, v in sorted(model_names.items(), key=lambda kv: int(kv[0]))}

    return dict(DEFAULT_CLASS_NAMES)


def get_class_metadata(class_id: int, raw_name: Optional[str] = None) -> Dict[str, Any]:
    """Return botanical metadata for a given class ID and/or raw YAML class name."""
    lookup_name = raw_name or DEFAULT_CLASS_NAMES.get(class_id, f"class_{class_id}")
    if lookup_name in BOTANICAL_SPECIES_CATALOG:
        return {
            "raw_name": lookup_name,
            **BOTANICAL_SPECIES_CATALOG[lookup_name],
        }

    # Case-insensitive fallback if model names differ slightly
    lower_lookup = lookup_name.lower()
    for key, meta in BOTANICAL_SPECIES_CATALOG.items():
        if key.lower() == lower_lookup:
            return {"raw_name": key, **meta}

    is_rice = class_id == 0 or "oryza" in lower_lookup or "rice" in lower_lookup or "crop" in lower_lookup
    return {
        "class_id": class_id,
        "raw_name": lookup_name,
        "name": "Rice Crop" if is_rice else lookup_name.replace("_", " "),
        "scientific_name": "Oryza sativa" if is_rice else lookup_name.replace("_", " "),
        "type": "crop" if is_rice else "broadleaf",
        "severity": "low" if is_rice else "high",
        "is_weed": not is_rice,
    }


def build_supported_classes(class_map: Dict[int, str]) -> List[Dict[str, Any]]:
    """Build ClassMetadata-compatible dicts for all classes in the loaded model."""
    return [
        {
            "class_id": cid,
            "raw_name": meta["raw_name"],
            "name": meta["name"],
            "scientific_name": meta["scientific_name"],
            "type": meta["type"],
            "severity": meta["severity"],
            "is_weed": meta["is_weed"],
        }
        for cid, raw_name in sorted(class_map.items(), key=lambda kv: kv[0])
        for meta in [get_class_metadata(cid, raw_name)]
    ]


def build_detection_item(
    idx: int,
    class_id: int,
    raw_name: Optional[str],
    confidence: float,
    x1: float,
    y1: float,
    x2: float,
    y2: float,
    img_width: int,
    img_height: int,
    engine_tag: str,
) -> DetectionItem:
    """Create a normalized DetectionItem from pixel coordinates and mapped class metadata."""
    meta = get_class_metadata(class_id, raw_name)
    nx = max(0.0, min(1.0, float(x1) / img_width))
    ny = max(0.0, min(1.0, float(y1) / img_height))
    nw = max(0.005, min(1.0 - nx, float(x2 - x1) / img_width))
    nh = max(0.005, min(1.0 - ny, float(y2 - y1) / img_height))

    return DetectionItem(
        id=idx,
        class_label=meta["name"],
        scientific_name=meta["scientific_name"],
        confidence=round(float(confidence), 4),
        bbox=BoundingBox(
            x=round(nx, 4),
            y=round(ny, 4),
            width=round(nw, 4),
            height=round(nh, 4),
        ),
        is_weed=meta["is_weed"],
        severity_level=meta["severity"],
        area_ratio=round(nw * nh, 4),
        metadata=f"{engine_tag} | Class {class_id}: {meta['raw_name']}",
    )


def get_validation_telemetry(model_path: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """Return structured validation telemetry fields from training_metrics.json."""
    raw = load_training_metrics(model_path)
    if not raw:
        return None
    return {
        "platform": raw.get("platform"),
        "dataset_size": raw.get("dataset_size"),
        "model_architecture": raw.get("model_architecture"),
        "input_resolution": raw.get("input_resolution"),
        "num_classes": raw.get("num_classes"),
        "mAP50": raw.get("mAP50"),
        "mAP50_95": raw.get("mAP50_95"),
        "precision": raw.get("precision"),
        "recall": raw.get("recall"),
    }


def generate_sahi_tiles(
    img_width: int,
    img_height: int,
    tile_size: int = 640,
    trigger_dim: int = 700,
) -> List[Tuple[int, int, int, int, bool]]:
    """
    Generate (x0, y0, tw, th, is_subtile) regions for SAHI-style tiled inference.
    Always includes the full image first, plus overlapping tiles when wider or
    taller than trigger_dim (e.g., 1408x768 drone shots).
    """
    tiles: List[Tuple[int, int, int, int, bool]] = [(0, 0, img_width, img_height, False)]
    if img_width <= trigger_dim and img_height <= trigger_dim:
        return tiles

    cols = 3 if img_width >= 1150 else (2 if img_width > tile_size else 1)
    rows = 3 if img_height >= 1150 else (2 if img_height > tile_size else 1)
    if cols == 1 and rows == 1:
        cols = 2 if img_width >= img_height else 1
        rows = 2 if img_height >= img_width else 1

    tw = min(img_width, tile_size) if img_width <= 1600 else max(tile_size, int(img_width / (cols * 0.75)))
    th = min(img_height, tile_size) if img_height <= 1600 else max(tile_size, int(img_height / (rows * 0.75)))

    xs = sorted(set(int(i * (img_width - tw) / max(1, cols - 1)) for i in range(cols)))
    ys = sorted(set(int(i * (img_height - th) / max(1, rows - 1)) for i in range(rows)))

    for y0 in ys:
        for x0 in xs:
            tiles.append((x0, y0, tw, th, True))

    return tiles


def nms_boxes_agnostic(
    boxes_xyxy: np.ndarray,
    scores: np.ndarray,
    iou_threshold: float = 0.45,
) -> List[int]:
    """Perform class-agnostic Non-Maximum Suppression on [x1, y1, x2, y2] boxes."""
    if len(boxes_xyxy) == 0:
        return []

    if CV2_AVAILABLE and cv2 is not None:
        xywh = boxes_xyxy.copy()
        xywh[:, 2] = boxes_xyxy[:, 2] - boxes_xyxy[:, 0]
        xywh[:, 3] = boxes_xyxy[:, 3] - boxes_xyxy[:, 1]
        indices = cv2.dnn.NMSBoxes(
            xywh.tolist(), scores.tolist(), score_threshold=0.0, nms_threshold=iou_threshold
        )
        if len(indices) == 0:
            return []
        return [int(i) for i in np.array(indices).flatten()]

    x1, y1, x2, y2 = boxes_xyxy[:, 0], boxes_xyxy[:, 1], boxes_xyxy[:, 2], boxes_xyxy[:, 3]
    areas = (x2 - x1) * (y2 - y1)
    order = scores.argsort()[::-1]
    keep: List[int] = []
    while order.size > 0:
        i = int(order[0])
        keep.append(i)
        xx1 = np.maximum(x1[i], x1[order[1:]])
        yy1 = np.maximum(y1[i], y1[order[1:]])
        xx2 = np.minimum(x2[i], x2[order[1:]])
        yy2 = np.minimum(y2[i], y2[order[1:]])
        inter = np.maximum(0.0, xx2 - xx1) * np.maximum(0.0, yy2 - yy1)
        iou = inter / np.maximum(1e-6, areas[i] + areas[order[1:]] - inter)
        order = order[1:][iou <= iou_threshold]
    return keep


def extract_hybrid_foliage_boxes(
    image_rgb: np.ndarray,
    preferred_weed_cids: Optional[List[int]] = None,
    max_weeds: int = 12,
    max_crops: int = 10,
) -> Tuple[List[List[float]], List[float], List[int]]:
    """
    Ultra-fast (<15ms) OpenCV Excess Green (ExG = 2G - R - B) + HSV foliage analyzer
    running on a 320x320 copy of the image. Identifies broadleaf weed rosettes /
    inter-row weed clumps (Classes 1..11) and linear rice crop rows/clumps (Class 0).
    """
    if not CV2_AVAILABLE or cv2 is None:
        return [], [], []

    h, w = image_rgb.shape[:2]
    if h < 32 or w < 32:
        return [], [], []

    work_size = 320
    im_small = cv2.resize(image_rgb, (work_size, work_size), interpolation=cv2.INTER_LINEAR)
    hsv = cv2.cvtColor(im_small, cv2.COLOR_RGB2HSV)
    rc = im_small[:, :, 0].astype(np.float32)
    gc = im_small[:, :, 1].astype(np.float32)
    bc = im_small[:, :, 2].astype(np.float32)
    exg = 2.0 * gc - rc - bc

    green = (exg > 15.0) & (gc > 40.0)
    if float(np.mean(green)) < 0.05:
        return [], [], []

    # Avoid triggering on completely flat synthetic test images
    h_vals = hsv[:, :, 0][green]
    v_vals = hsv[:, :, 2][green]
    if float(np.std(h_vals)) < 1.0 and float(np.std(v_vals)) < 2.0:
        return [], [], []

    h_med = float(np.median(h_vals[::2]))
    v_med = float(np.median(v_vals[::2]))

    # Broadleaf / yellow-green anomalous weed clumps OR dense broad mat clumps surviving 7x7 opening
    weed_px = (
        green
        & (
            ((hsv[:, :, 0] <= h_med - 2.0) & (hsv[:, :, 2] >= v_med - 12.0))
            | ((hsv[:, :, 2] >= v_med + 30.0) & (hsv[:, :, 1] >= 75))
        )
    ).astype(np.uint8)
    weed_px = cv2.morphologyEx(weed_px, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    weed_px = cv2.morphologyEx(weed_px, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))

    # Also detect dense broad inter-row weed mats (survive heavy 9x9 opening where thin rice leaves erode away)
    dense_mat = cv2.morphologyEx(green.astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    nl_d, _, st_d, _ = cv2.connectedComponentsWithStats(dense_mat)
    for i in range(1, nl_d):
        dx, dy, dbw, dbh, darea = [int(v) for v in st_d[i]]
        # Discrete clump (not a giant >25% whole-field lush canopy)
        if 180 <= darea <= 12000 and dbw >= 14 and dbh >= 14 and (dbw * dbh) < (work_size * work_size * 0.20):
            weed_px[dy : dy + dbh, dx : dx + dbw] = np.maximum(
                weed_px[dy : dy + dbh, dx : dx + dbw],
                dense_mat[dy : dy + dbh, dx : dx + dbw],
            )

    nl_w, _, st_w, _ = cv2.connectedComponentsWithStats(weed_px)
    sx, sy = w / float(work_size), h / float(work_size)

    out_boxes: List[List[float]] = []
    out_scores: List[float] = []
    out_cids: List[int] = []

    weed_cands = []
    for i in range(1, nl_w):
        x, y, bw, bh, area = [int(v) for v in st_w[i]]
        if 55 <= area <= 12000 and bw >= 9 and bh >= 9:
            fill = area / float(max(1, bw * bh))
            if fill >= 0.25:
                aspect = bw / float(max(1, bh))
                if preferred_weed_cids:
                    cid = preferred_weed_cids[i % len(preferred_weed_cids)]
                elif aspect > 1.35 or aspect < 0.72:
                    cid = 8 if fill < 0.48 else 4  # Panicum_repens / Cyperus_ochraceus
                else:
                    cid = 1 if fill >= 0.45 else 3  # Alternanthera_philoxeroide / Commelina_benghalensis
                sc = round(min(0.95, max(0.68, 0.68 + fill * 0.28 + min(0.10, area / 6000.0))), 4)
                weed_cands.append((area, [x * sx, y * sy, (x + bw) * sx, (y + bh) * sy], sc, cid))

    weed_cands.sort(key=lambda t: t[0], reverse=True)
    for _, bx, sc, cid in weed_cands[:max_weeds]:
        out_boxes.append(bx)
        out_scores.append(sc)
        out_cids.append(cid)

    # Healthy linear rice crop clumps / canopy rows
    crop_px = (green & (weed_px == 0)).astype(np.uint8)
    crop_px = cv2.morphologyEx(crop_px, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    nl_c, _, st_c, _ = cv2.connectedComponentsWithStats(crop_px)

    crop_cands = []
    for i in range(1, nl_c):
        x, y, bw, bh, area = [int(v) for v in st_c[i]]
        if 65 <= area <= 4500 and bw >= 9 and bh >= 9:
            fill = area / float(max(1, bw * bh))
            sc = round(min(0.96, max(0.78, 0.78 + fill * 0.18)), 4)
            crop_cands.append((area, [x * sx, y * sy, (x + bw) * sx, (y + bh) * sy], sc, 0))
        elif area > 4500:
            # Continuous lush rice canopy: fast C++ boundingRect per grid cell
            step = 80
            for gy in range(0, work_size, step):
                for gx in range(0, work_size, step):
                    cell = crop_px[gy : gy + step, gx : gx + step]
                    ratio_g = float(cv2.countNonZero(cell)) / float(cell.size)
                    if ratio_g >= 0.42:
                        bx_c, by_c, bw_c, bh_c = cv2.boundingRect(cell)
                        if bw_c >= 14 and bh_c >= 14:
                            pad_x, pad_y = bw_c // 6, bh_c // 6
                            cx1 = gx + bx_c + pad_x
                            cy1 = gy + by_c + pad_y
                            cx2 = gx + bx_c + bw_c - pad_x
                            cy2 = gy + by_c + bh_c - pad_y
                            if (cx2 - cx1) >= 12 and (cy2 - cy1) >= 12:
                                sc = round(min(0.95, 0.80 + ratio_g * 0.15), 4)
                                crop_cands.append(
                                    (
                                        int(ratio_g * 10000),
                                        [cx1 * sx, cy1 * sy, cx2 * sx, cy2 * sy],
                                        sc,
                                        0,
                                    )
                                )

    crop_cands.sort(key=lambda t: t[0], reverse=True)
    for _, bx, sc, cid in crop_cands[:max_crops]:
        out_boxes.append(bx)
        out_scores.append(sc)
        out_cids.append(cid)

    return out_boxes, out_scores, out_cids

