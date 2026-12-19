import base64
import io
from typing import Tuple
import numpy as np
from fastapi import HTTPException, status
from PIL import Image, ImageOps, UnidentifiedImageError
from app.config import Settings

ALLOWED_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
ALLOWED_PIL_FORMATS = {"JPEG", "PNG", "WEBP"}


class ValidatedImage:
    def __init__(self, pil_image: Image.Image, rgb_array: np.ndarray, mime_type: str):
        self.pil_image = pil_image
        self.rgb_array = rgb_array
        self.mime_type = mime_type
        self.width, self.height = pil_image.size


def validate_and_decode_image(
    raw_bytes: bytes,
    content_type: str | None,
    settings: Settings,
) -> ValidatedImage:
    if not raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )

    if len(raw_bytes) > settings.max_image_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Image exceeds maximum allowed size of {settings.MAX_IMAGE_SIZE_MB}MB.",
        )

    if content_type and content_type.lower() not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Please upload JPG, JPEG, PNG, or WebP.",
        )

    try:
        img = Image.open(io.BytesIO(raw_bytes))
        img_format = (img.format or "").upper()
        if img_format not in ALLOWED_PIL_FORMATS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid image container. Only JPEG, PNG, and WebP images are accepted.",
            )
        img = ImageOps.exif_transpose(img).convert("RGB")
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not decode image file: {str(exc)}",
        ) from exc

    width, height = img.size
    if width < settings.MIN_IMAGE_DIM or height < settings.MIN_IMAGE_DIM:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image dimensions ({width}x{height}) are too small. Minimum required is {settings.MIN_IMAGE_DIM}x{settings.MIN_IMAGE_DIM}px.",
        )
    if width > settings.MAX_IMAGE_DIM or height > settings.MAX_IMAGE_DIM:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image dimensions ({width}x{height}) exceed {settings.MAX_IMAGE_DIM}px limit.",
        )

    # Cap working copy at 1024px max side for consistent fast CV latency
    max_side = 1024
    if max(width, height) > max_side:
        img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)

    rgb_array = np.array(img, dtype=np.uint8)
    mime = f"image/{img_format.lower()}"
    return ValidatedImage(pil_image=img, rgb_array=rgb_array, mime_type=mime)


def pil_to_jpeg_data_url(img: Image.Image, quality: int = 88) -> str:
    buf = io.BytesIO()
    img.convert("RGB").save(buf, format="JPEG", quality=quality, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"


def compute_bounding_box(landmarks: list[dict], width: int, height: int) -> Tuple[int, int, int, int]:
    xs = [int(pt["x"] * width) for pt in landmarks]
    ys = [int(pt["y"] * height) for pt in landmarks]
    if not xs or not ys:
        return int(width * 0.28), int(height * 0.2), int(width * 0.44), int(height * 0.52)
    min_x, max_x = max(0, min(xs)), min(width, max(xs))
    min_y, max_y = max(0, min(ys)), min(height, max(ys))
    return min_x, min_y, max(40, max_x - min_x), max(40, max_y - min_y)
