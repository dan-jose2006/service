import numpy as np
from PIL import Image, ImageDraw, ImageFont
from typing import List
from backend.app.schemas.detection import DetectionItem


def render_pinpointed_annotations(
    image: np.ndarray,
    detections: List[DetectionItem]
) -> np.ndarray:
    """
    Renders pinpointed leaf-cluster bounding boxes and badges:
    - Weeds: Royal blue/violet (#5B4DF5) or High-severity red (#EF4444) rounded box
             with attached pill badge '{weed} · spray'.
    - Crops: Lavender (#A78BFA) border with attached pointing tag 'crop'.
    """
    if not isinstance(image, np.ndarray):
        raise ValueError("Image must be a numpy ndarray")

    pil_img = Image.fromarray(image.copy())
    w, h = pil_img.size

    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw_overlay = ImageDraw.Draw(overlay)
    draw_main = ImageDraw.Draw(pil_img)

    font_size = max(11, int(min(w, h) * 0.022))
    try:
        font = ImageFont.truetype("segoeui.ttf", font_size)
        font_small = ImageFont.truetype("segoeui.ttf", max(10, font_size - 2))
    except Exception:
        try:
            font = ImageFont.truetype("arial.ttf", font_size)
            font_small = ImageFont.truetype("arial.ttf", max(10, font_size - 2))
        except Exception:
            font = ImageFont.load_default()
            font_small = font

    for det in detections:
        x1 = int(det.bbox.x * w)
        y1 = int(det.bbox.y * h)
        x2 = int((det.bbox.x + det.bbox.width) * w)
        y2 = int((det.bbox.y + det.bbox.height) * h)

        x1 = max(1, min(w - 12, x1))
        y1 = max(1, min(h - 12, y1))
        x2 = max(x1 + 10, min(w - 1, x2))
        y2 = max(y1 + 10, min(h - 1, y2))

        if det.is_weed:
            # Royal blue/violet or red
            if det.severity_level == "high" and "red" in det.class_label.lower():
                box_color = (239, 68, 68)
            elif det.severity_level == "high":
                box_color = (91, 77, 245)
            else:
                box_color = (59, 130, 246)

            box_radius = max(4, min(10, int((x2 - x1) * 0.08)))
            draw_main.rounded_rectangle([x1, y1, x2, y2], radius=box_radius, outline=box_color, width=2)
            draw_overlay.rounded_rectangle([x1, y1, x2, y2], radius=box_radius, fill=(*box_color, 20))

            badge_text = det.class_label
            if "spray" not in badge_text and "monitor" not in badge_text:
                badge_text = f"{badge_text} · spray"

            bbox_text = draw_main.textbbox((0, 0), badge_text, font=font)
            text_w = bbox_text[2] - bbox_text[0]
            text_h = bbox_text[3] - bbox_text[1]

            pill_pad_x = 10
            pill_pad_y = 5
            pill_w = min(w - 4, text_w + (pill_pad_x * 2))
            pill_h = min(h - 4, text_h + (pill_pad_y * 2))

            pill_x1 = max(2, min(w - pill_w - 2, x1))
            pill_x2 = min(w - 2, max(pill_x1 + 4, pill_x1 + pill_w))
            if y1 - pill_h + 3 >= 2:
                pill_y1 = y1 - pill_h + 3
                pill_y2 = max(pill_y1 + 4, y1 + 3)
            else:
                pill_y1 = max(2, y1)
                pill_y2 = min(h - 2, max(pill_y1 + 4, pill_y1 + pill_h))

            pill_radius = max(4, min(8, int((pill_y2 - pill_y1) * 0.35)))
            draw_main.rounded_rectangle([pill_x1, pill_y1, pill_x2, pill_y2], radius=pill_radius, fill=box_color)

            tx = pill_x1 + pill_pad_x
            ty = pill_y1 + pill_pad_y - 1
            draw_main.text((tx, ty), badge_text, font=font, fill=(255, 255, 255))

        else:
            # Crop styling: Soft lavender (#A78BFA)
            crop_color = (167, 139, 250)
            tag_text = "crop"
            bbox_t = draw_main.textbbox((0, 0), tag_text, font=font_small)
            tw = bbox_t[2] - bbox_t[0]
            th = bbox_t[3] - bbox_t[1]

            px = 8
            py = 4
            pw = min(w - 4, tw + (px * 2))
            ph = min(h - 4, th + (py * 2))

            tag_x1 = max(2, min(w - pw - 2, x2 - pw // 2))
            tag_x2 = min(w - 2, max(tag_x1 + 4, tag_x1 + pw))
            if y1 - ph >= 2:
                tag_y1 = y1 - ph
                tag_y2 = max(tag_y1 + 4, y1)
            else:
                tag_y1 = max(2, y1)
                tag_y2 = min(h - 2, max(tag_y1 + 4, tag_y1 + ph))

            tag_radius = max(3, min(6, int((tag_y2 - tag_y1) * 0.35)))
            draw_main.rounded_rectangle([tag_x1, tag_y1, tag_x2, tag_y2], radius=tag_radius, fill=crop_color)

            tx = tag_x1 + px
            ty = tag_y1 + py - 1
            draw_main.text((tx, ty), tag_text, font=font_small, fill=(255, 255, 255))

    pil_img.paste(overlay, (0, 0), overlay)
    return np.array(pil_img)
