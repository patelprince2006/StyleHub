from fastapi import APIRouter, Depends, File, UploadFile
from app.config import Settings, get_settings
from app.schemas.ai_schemas import FaceAnalysisResponse
from app.services.face_landmarks import analyze_portrait_face
from app.services.image_processing import validate_and_decode_image
from app.utils.security import verify_internal_service_key

router = APIRouter(prefix="/ai", tags=["Face Shape Analysis"])


@router.post("/analyze-face", response_model=FaceAnalysisResponse)
async def analyze_face(
    image: UploadFile = File(...),
    _: str = Depends(verify_internal_service_key),
    settings: Settings = Depends(get_settings),
):
    raw_bytes = await image.read()
    validated = validate_and_decode_image(raw_bytes, image.content_type, settings)
    return analyze_portrait_face(validated)
