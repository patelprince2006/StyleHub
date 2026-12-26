import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.routes import chatbot, face_shape, hairstyle, recommendations
from app.services.face_landmarks import HAS_MEDIAPIPE

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.APP_NAME,
        version="3.0.0",
        description="StyleHub Phase 3 Python AI Service: Face Shape Analysis, Virtual Hairstyle Try-On, Weighted Salon Recommendations, and Haircare Assistant.",
        docs_url=None if settings.production else "/docs",
        redoc_url=None if settings.production else "/redoc",
        openapi_url=None if settings.production else "/openapi.json",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "X-AI-Service-Key"],
    )

    app.include_router(face_shape.router)
    app.include_router(hairstyle.router)
    app.include_router(recommendations.router)
    app.include_router(chatbot.router)

    @app.get("/health", tags=["System"])
    def health_check():
        return {
            "status": "ok",
            "service": settings.APP_NAME,
            "mediapipeAvailable": HAS_MEDIAPIPE,
            "externalTryOnConfigured": settings.replicate_enabled or settings.huggingface_enabled,
            "externalChatConfigured": settings.openai_enabled,
            "activeTryOnProvider": (
                "replicate_ai"
                if settings.replicate_enabled
                else ("huggingface_ai" if settings.huggingface_enabled else "local_cv_demo")
            ),
            "activeChatProvider": "openai_grounded" if settings.openai_enabled else "grounded_assistant_demo",
        }

    return app


app = create_app()
