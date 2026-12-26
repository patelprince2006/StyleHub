from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


DEV_AI_KEY = "stylehub-ai-internal-dev-key"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "StyleHub AI Service"
    ENV: str = ""
    NODE_ENV: str = "development"
    AI_SERVICE_PORT: int = 8000
    AI_SERVICE_API_KEY: str = DEV_AI_KEY
    AI_CORS_ORIGINS: str = "http://localhost:4000,http://localhost:3000"

    MAX_IMAGE_SIZE_MB: int = 8
    MIN_IMAGE_DIM: int = 200
    MAX_IMAGE_DIM: int = 4096
    RATE_LIMIT_PER_MINUTE: int = 90
    REQUEST_TIMEOUT_SECONDS: float = 45.0

    # External AI Providers (Optional - clear demo fallback activates when unset)
    REPLICATE_API_TOKEN: str = ""
    REPLICATE_HAIRSTYLE_MODEL: str = "tencentarc/photomaker-style"
    HUGGINGFACE_API_TOKEN: str = ""
    HF_TRYON_MODEL: str = "stabilityai/stable-diffusion-xl-base-1.0"
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"

    @property
    def production(self) -> bool:
        return any(value.strip().lower() == "production" for value in (self.ENV, self.NODE_ENV))

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.AI_CORS_ORIGINS.split(",") if o.strip()]

    @property
    def max_image_bytes(self) -> int:
        return self.MAX_IMAGE_SIZE_MB * 1024 * 1024

    @property
    def replicate_enabled(self) -> bool:
        tok = self.REPLICATE_API_TOKEN.strip()
        return bool(tok and not tok.startswith("your_"))

    @property
    def huggingface_enabled(self) -> bool:
        tok = self.HUGGINGFACE_API_TOKEN.strip()
        return bool(tok and not tok.startswith("your_"))

    @property
    def openai_enabled(self) -> bool:
        tok = self.OPENAI_API_KEY.strip()
        return bool(tok and not tok.startswith("your_"))


@lru_cache()
def get_settings() -> Settings:
    return Settings()
