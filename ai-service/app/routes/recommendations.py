from fastapi import APIRouter, Depends
from app.schemas.ai_schemas import (
    RecommendHairstylesRequest,
    RecommendHairstylesResponse,
    RecommendSalonsRequest,
    RecommendSalonsResponse,
)
from app.services.salon_recommendation import recommend_hairstyles, score_and_rank_salons
from app.utils.security import verify_internal_service_key

router = APIRouter(prefix="/ai", tags=["AI Recommendations"])


@router.post("/recommend-hairstyles", response_model=RecommendHairstylesResponse)
async def recommend_hairstyles_endpoint(
    payload: RecommendHairstylesRequest,
    _: str = Depends(verify_internal_service_key),
):
    return recommend_hairstyles(payload)


@router.post("/recommend-salons", response_model=RecommendSalonsResponse)
async def recommend_salons_endpoint(
    payload: RecommendSalonsRequest,
    _: str = Depends(verify_internal_service_key),
):
    return score_and_rank_salons(payload)
