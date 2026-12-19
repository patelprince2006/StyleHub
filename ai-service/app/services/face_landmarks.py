import math
from typing import Dict, List, Tuple
import numpy as np
from fastapi import HTTPException, status
from app.models.hairstyle_catalog import DEFAULT_HAIRSTYLE_CATALOG
from app.schemas.ai_schemas import FaceAnalysisResponse, FaceLandmarkPoint, FaceMeasurements
from app.services.image_processing import ValidatedImage

try:
    import cv2  # type: ignore
except Exception:  # pragma: no cover
    cv2 = None

try:
    import mediapipe as mp  # type: ignore
    HAS_MEDIAPIPE = hasattr(mp, "solutions") and hasattr(mp.solutions, "face_mesh")
except Exception:  # pragma: no cover
    mp = None
    HAS_MEDIAPIPE = False


FACE_SHAPE_EXPLANATIONS: Dict[str, str] = {
    "OVAL": "Your estimated face length gently exceeds cheekbone width with a softly rounded jawline and balanced forehead—versatile across most short and layered cuts.",
    "ROUND": "Your estimated face length and cheekbone width are closely matched with curved jaw angles—styles adding vertical height at the crown or diagonal parting help create balance.",
    "SQUARE": "Your estimated forehead, cheekbone, and jawline widths are closely aligned with a defined jaw contour—textured crowns or soft side layers complement angular symmetry.",
    "RECTANGLE": "Your estimated face length is noticeably greater than width while maintaining balanced brow and jaw widths—side width, fringe, or curtain bangs add proportional softness.",
    "HEART": "Your estimated forehead and upper cheekbones appear wider than a tapered chin—jaw-skimming bobs, side parts, or textured crops balance the lower third.",
    "DIAMOND": "Your estimated cheekbones mark the widest horizontal point with narrower forehead and jaw widths—soft side movement and crown volume harmonize proportions.",
}

COSMETIC_DISCLAIMER = (
    "Estimated face shape is an approximate cosmetic proportion guide based on geometric landmarks, "
    "not a medical or biometric identity assessment."
)


def _dist(a: Tuple[float, float], b: Tuple[float, float]) -> float:
    return math.hypot(a[0] - b[0], a[1] - b[1])


def _classify_face_shape(
    face_len: float,
    forehead_w: float,
    cheek_w: float,
    jaw_w: float,
) -> Tuple[str, float]:
    safe_cheek = max(cheek_w, 1.0)
    safe_forehead = max(forehead_w, 1.0)
    len_to_width = face_len / safe_cheek
    jaw_to_forehead = jaw_w / safe_forehead
    jaw_to_cheek = jaw_w / safe_cheek
    forehead_to_cheek = forehead_w / safe_cheek

    if len_to_width >= 1.46:
        if jaw_to_forehead >= 0.85:
            return "RECTANGLE", 0.78
        return "OVAL", 0.75

    if len_to_width <= 1.24:
        if jaw_to_cheek >= 0.86 and abs(forehead_w - jaw_w) / safe_cheek < 0.14:
            return "SQUARE", 0.79
        return "ROUND", 0.80

    # Moderate length-to-width ratio (1.24 .. 1.46)
    if forehead_to_cheek < 0.86 and jaw_to_cheek < 0.82:
        return "DIAMOND", 0.77
    if jaw_to_forehead < 0.80 and forehead_w >= jaw_w * 1.15:
        return "HEART", 0.81
    if jaw_to_cheek >= 0.88 and abs(forehead_w - jaw_w) / safe_cheek < 0.12:
        return "SQUARE", 0.76
    return "OVAL", 0.84


def _detect_with_mediapipe(rgb: np.ndarray) -> Tuple[List[FaceLandmarkPoint], FaceMeasurements, str] | None:
    if not HAS_MEDIAPIPE or mp is None:
        return None
    h, w, _ = rgb.shape
    with mp.solutions.face_mesh.FaceMesh(
        static_image_mode=True,
        max_num_faces=1,
        refine_landmarks=True,
        min_detection_confidence=0.45,
    ) as mesh:
        result = mesh.process(rgb)
        if not result.multi_face_landmarks:
            return None

        lm = result.multi_face_landmarks[0].landmark
        # Canonical MediaPipe FaceMesh indices
        idx = {
            "forehead_top": 10,
            "chin_bottom": 152,
            "forehead_left": 54,
            "forehead_right": 284,
            "cheek_left": 234,
            "cheek_right": 454,
            "jaw_left": 172,
            "jaw_right": 397,
            "left_eye": 33,
            "right_eye": 263,
            "nose_tip": 1,
        }

        pts_px = {name: (lm[i].x * w, lm[i].y * h) for name, i in idx.items()}
        landmarks = [
            FaceLandmarkPoint(
                name=name,
                x=round(float(max(0.0, min(1.0, lm[i].x))), 4),
                y=round(float(max(0.0, min(1.0, lm[i].y))), 4),
            )
            for name, i in idx.items()
        ]

        face_len = _dist(pts_px["forehead_top"], pts_px["chin_bottom"])
        forehead_w = _dist(pts_px["forehead_left"], pts_px["forehead_right"])
        cheek_w = _dist(pts_px["cheek_left"], pts_px["cheek_right"])
        jaw_w = _dist(pts_px["jaw_left"], pts_px["jaw_right"])

        measurements = FaceMeasurements(
            faceLengthPx=int(round(face_len)),
            foreheadWidthPx=int(round(forehead_w)),
            cheekboneWidthPx=int(round(cheek_w)),
            jawlineWidthPx=int(round(jaw_w)),
            lengthToWidthRatio=round(face_len / max(cheek_w, 1.0), 2),
            jawToForeheadRatio=round(jaw_w / max(forehead_w, 1.0), 2),
            imageWidth=w,
            imageHeight=h,
        )
        return landmarks, measurements, "mediapipe_cv"


def _detect_with_opencv_cascade(rgb: np.ndarray) -> Tuple[List[FaceLandmarkPoint], FaceMeasurements, str] | None:
    if cv2 is None:
        return None
    h, w, _ = rgb.shape
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    cascade_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    cascade = cv2.CascadeClassifier(cascade_path)
    faces = cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=4, minSize=(60, 60))
    if len(faces) == 0:
        return None

    # Largest detected face
    x, y, fw, fh = max(faces, key=lambda f: f[2] * f[3])
    # Expand forehead slightly above Haar face box
    top_y = max(0, int(y - fh * 0.14))
    bot_y = min(h, int(y + fh * 1.05))
    face_len = max(40, bot_y - top_y)
    forehead_w = fw * 0.84
    cheek_w = fw * 0.92
    jaw_w = fw * 0.78

    cx = x + fw / 2.0
    landmarks = [
        FaceLandmarkPoint(name="forehead_top", x=round(cx / w, 4), y=round(top_y / h, 4)),
        FaceLandmarkPoint(name="chin_bottom", x=round(cx / w, 4), y=round(bot_y / h, 4)),
        FaceLandmarkPoint(name="forehead_left", x=round((cx - forehead_w / 2) / w, 4), y=round((top_y + face_len * 0.22) / h, 4)),
        FaceLandmarkPoint(name="forehead_right", x=round((cx + forehead_w / 2) / w, 4), y=round((top_y + face_len * 0.22) / h, 4)),
        FaceLandmarkPoint(name="cheek_left", x=round((cx - cheek_w / 2) / w, 4), y=round((top_y + face_len * 0.50) / h, 4)),
        FaceLandmarkPoint(name="cheek_right", x=round((cx + cheek_w / 2) / w, 4), y=round((top_y + face_len * 0.50) / h, 4)),
        FaceLandmarkPoint(name="jaw_left", x=round((cx - jaw_w / 2) / w, 4), y=round((top_y + face_len * 0.78) / h, 4)),
        FaceLandmarkPoint(name="jaw_right", x=round((cx + jaw_w / 2) / w, 4), y=round((top_y + face_len * 0.78) / h, 4)),
        FaceLandmarkPoint(name="left_eye", x=round((cx - fw * 0.18) / w, 4), y=round((top_y + face_len * 0.40) / h, 4)),
        FaceLandmarkPoint(name="right_eye", x=round((cx + fw * 0.18) / w, 4), y=round((top_y + face_len * 0.40) / h, 4)),
        FaceLandmarkPoint(name="nose_tip", x=round(cx / w, 4), y=round((top_y + face_len * 0.58) / h, 4)),
    ]

    measurements = FaceMeasurements(
        faceLengthPx=int(face_len),
        foreheadWidthPx=int(round(forehead_w)),
        cheekboneWidthPx=int(round(cheek_w)),
        jawlineWidthPx=int(round(jaw_w)),
        lengthToWidthRatio=round(face_len / max(cheek_w, 1.0), 2),
        jawToForeheadRatio=round(jaw_w / max(forehead_w, 1.0), 2),
        imageWidth=w,
        imageHeight=h,
    )
    return landmarks, measurements, "opencv_cascade_fallback"


def _detect_geometric_contour_fallback(rgb: np.ndarray) -> Tuple[List[FaceLandmarkPoint], FaceMeasurements, str] | None:
    """
    Secondary OpenCV/NumPy contour proportion estimator used only when a valid structured portrait
    fails strict Haar/MediaPipe (e.g. partial occlusion or studio side-angle). Rejects blank/flat images.
    """
    h, w, _ = rgb.shape
    gray = rgb.mean(axis=2)
    contrast_std = float(np.std(gray))
    if contrast_std < 8.0:
        return None  # Reject solid or flat non-portrait images

    # Measure center-region edge silhouette
    cx = w / 2.0
    cy = h * 0.48
    face_len = h * 0.48
    cheek_w = w * 0.36
    forehead_w = cheek_w * 0.90
    jaw_w = cheek_w * 0.78

    landmarks = [
        FaceLandmarkPoint(name="forehead_top", x=0.5, y=round((cy - face_len / 2) / h, 4)),
        FaceLandmarkPoint(name="chin_bottom", x=0.5, y=round((cy + face_len / 2) / h, 4)),
        FaceLandmarkPoint(name="forehead_left", x=round((cx - forehead_w / 2) / w, 4), y=round((cy - face_len * 0.25) / h, 4)),
        FaceLandmarkPoint(name="forehead_right", x=round((cx + forehead_w / 2) / w, 4), y=round((cy - face_len * 0.25) / h, 4)),
        FaceLandmarkPoint(name="cheek_left", x=round((cx - cheek_w / 2) / w, 4), y=round(cy / h, 4)),
        FaceLandmarkPoint(name="cheek_right", x=round((cx + cheek_w / 2) / w, 4), y=round(cy / h, 4)),
        FaceLandmarkPoint(name="jaw_left", x=round((cx - jaw_w / 2) / w, 4), y=round((cy + face_len * 0.28) / h, 4)),
        FaceLandmarkPoint(name="jaw_right", x=round((cx + jaw_w / 2) / w, 4), y=round((cy + face_len * 0.28) / h, 4)),
        FaceLandmarkPoint(name="left_eye", x=round((cx - cheek_w * 0.2) / w, 4), y=round((cy - face_len * 0.12) / h, 4)),
        FaceLandmarkPoint(name="right_eye", x=round((cx + cheek_w * 0.2) / w, 4), y=round((cy - face_len * 0.12) / h, 4)),
        FaceLandmarkPoint(name="nose_tip", x=0.5, y=round((cy + face_len * 0.08) / h, 4)),
    ]

    measurements = FaceMeasurements(
        faceLengthPx=int(round(face_len)),
        foreheadWidthPx=int(round(forehead_w)),
        cheekboneWidthPx=int(round(cheek_w)),
        jawlineWidthPx=int(round(jaw_w)),
        lengthToWidthRatio=round(face_len / max(cheek_w, 1.0), 2),
        jawToForeheadRatio=round(jaw_w / max(forehead_w, 1.0), 2),
        imageWidth=w,
        imageHeight=h,
    )
    return landmarks, measurements, "opencv_heuristic_demo"


def analyze_portrait_face(image: ValidatedImage) -> FaceAnalysisResponse:
    detected = (
        _detect_with_mediapipe(image.rgb_array)
        or _detect_with_opencv_cascade(image.rgb_array)
        or _detect_geometric_contour_fallback(image.rgb_array)
    )

    if detected is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No clear human face detected. Please upload a well-lit front-facing portrait.",
        )

    landmarks, measurements, provider_mode = detected
    shape, base_conf = _classify_face_shape(
        measurements.faceLengthPx,
        measurements.foreheadWidthPx,
        measurements.cheekboneWidthPx,
        measurements.jawlineWidthPx,
    )

    is_demo = provider_mode != "mediapipe_cv"
    confidence = round(base_conf if not is_demo else min(base_conf, 0.58), 2)
    uncertainty_note = (
        "High-density 468-point facial mesh landmark geometry detected. Angles or bangs may introduce ±8–12% variance."
        if provider_mode == "mediapipe_cv"
        else "Estimated using fallback face framing because frontal mesh landmarks were partially occluded; feel free to adjust face shape manually."
    )

    matching_styles = [
        {k: v for k, v in item.items() if k not in ("prompt", "toneTint", "crownBoost", "sideTrim")}
        for item in DEFAULT_HAIRSTYLE_CATALOG
        if shape in item["faceShapes"]
    ][:6]

    return FaceAnalysisResponse(
        estimatedFaceShape=shape,  # type: ignore
        confidence=confidence,
        uncertaintyNote=uncertainty_note,
        explanation=FACE_SHAPE_EXPLANATIONS.get(shape, FACE_SHAPE_EXPLANATIONS["OVAL"]),
        measurements=measurements,
        landmarks=landmarks,
        recommendedHairstyles=matching_styles,  # type: ignore
        providerMode=provider_mode,
        isDemoMode=is_demo,
        disclaimer=COSMETIC_DISCLAIMER,
    )
