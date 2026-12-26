import secrets
import time
from collections import defaultdict, deque
from typing import Deque, Dict
from fastapi import Depends, Header, HTTPException, Request, status
from app.config import DEV_AI_KEY, Settings, get_settings


class SlidingWindowRateLimiter:
    def __init__(self) -> None:
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)

    def check(self, key: str, limit: int, window_seconds: int = 60) -> None:
        now = time.monotonic()
        bucket = self._hits[key]
        cutoff = now - window_seconds
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="AI service rate limit exceeded. Please retry shortly.",
            )
        bucket.append(now)


rate_limiter = SlidingWindowRateLimiter()


async def verify_internal_service_key(
    request: Request,
    x_ai_service_key: str | None = Header(default=None, alias="X-AI-Service-Key"),
    settings: Settings = Depends(get_settings),
) -> str:
    client_host = request.client.host if request.client else "unknown"
    rate_limiter.check(f"ai:{client_host}", limit=settings.RATE_LIMIT_PER_MINUTE)

    expected = settings.AI_SERVICE_API_KEY.strip()
    if settings.production and (not expected or expected == DEV_AI_KEY):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="AI service authentication is not configured.",
        )
    if not expected:
        return "unauthenticated-dev"

    if not x_ai_service_key or not secrets.compare_digest(x_ai_service_key.encode(), expected.encode()):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized AI service request: missing or invalid X-AI-Service-Key.",
        )
    return x_ai_service_key
