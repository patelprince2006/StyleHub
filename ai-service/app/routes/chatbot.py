from fastapi import APIRouter, Depends
from app.config import Settings, get_settings
from app.schemas.ai_schemas import ChatRequest, ChatResponse
from app.services.chatbot_service import generate_assistant_reply
from app.utils.security import verify_internal_service_key

router = APIRouter(prefix="/ai", tags=["StyleHub AI Assistant"])


@router.post("/chat", response_model=ChatResponse)
async def ai_chat(
    payload: ChatRequest,
    _: str = Depends(verify_internal_service_key),
    settings: Settings = Depends(get_settings),
):
    return await generate_assistant_reply(payload, settings)
