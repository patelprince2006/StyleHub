import pytest
from fastapi.testclient import TestClient

from app.config import DEV_AI_KEY, get_settings
from app.main import create_app


@pytest.fixture
def environment(monkeypatch):
    monkeypatch.setenv("NODE_ENV", "development")
    monkeypatch.setenv("ENV", "production")
    get_settings.cache_clear()
    yield monkeypatch
    get_settings.cache_clear()


@pytest.mark.parametrize("key", ["", "    ", DEV_AI_KEY])
def test_unconfigured_production_key_never_authorizes(environment, key):
    environment.setenv("AI_SERVICE_API_KEY", key)
    with TestClient(create_app()) as client:
        response = client.post("/ai/chat", json={}, headers={"X-AI-Service-Key": DEV_AI_KEY})
        assert response.status_code == 500
        assert DEV_AI_KEY not in response.text


@pytest.mark.parametrize("env", ["ENV", "NODE_ENV"])
def test_production_requires_auth_and_hides_docs(environment, env):
    environment.setenv("ENV", "development")
    environment.setenv(env, "production")
    environment.setenv("AI_SERVICE_API_KEY", "internal-test-key")
    with TestClient(create_app()) as client:
        assert client.get("/health").status_code == 200
        for endpoint in ("/docs", "/redoc", "/openapi.json"):
            assert client.get(endpoint).status_code == 404
        assert client.post("/ai/chat", json={}).status_code == 401
        assert client.post("/ai/chat", json={}, headers={"X-AI-Service-Key": "wrong"}).status_code == 401
        # The valid key reaches body validation without invoking an AI provider.
        assert client.post("/ai/chat", json={}, headers={"X-AI-Service-Key": "internal-test-key"}).status_code == 422


def test_local_docs_and_explicit_keyless_mode(environment):
    environment.setenv("ENV", "development")
    environment.setenv("AI_SERVICE_API_KEY", "")
    with TestClient(create_app()) as client:
        assert client.get("/docs").status_code == 200
        assert client.get("/redoc").status_code == 200
        assert client.post("/ai/chat", json={}).status_code == 422
