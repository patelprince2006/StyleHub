from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from app.config import Settings, get_settings
from app.schemas.ai_schemas import TryOnJobCreateResponse, TryOnJobStatusResponse
from app.services.hairstyle_generation import enqueue_tryon_job, job_store
from app.services.image_processing import validate_and_decode_image
from app.utils.security import verify_internal_service_key

router = APIRouter(prefix="/ai", tags=["Virtual Hairstyle Try-On"])


@router.post("/try-on", response_model=TryOnJobCreateResponse)
async def start_hairstyle_try_on(
    image: UploadFile = File(...),
    hairstyleId: str = Form("textured-crop"),
    consentGranted: bool = Form(True),
    _: str = Depends(verify_internal_service_key),
    settings: Settings = Depends(get_settings),
):
    if (settings.replicate_enabled or settings.huggingface_enabled) and not consentGranted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit customer consent is required before uploading portraits to external AI providers.",
        )

    raw_bytes = await image.read()
    validated = validate_and_decode_image(raw_bytes, image.content_type, settings)
    return enqueue_tryon_job(validated, hairstyleId, settings)


@router.get("/try-on/jobs/{job_id}", response_model=TryOnJobStatusResponse)
async def get_try_on_job_status(
    job_id: str,
    _: str = Depends(verify_internal_service_key),
):
    job = job_store.get(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Try-on job '{job_id}' was not found or has expired.",
        )
    return job
