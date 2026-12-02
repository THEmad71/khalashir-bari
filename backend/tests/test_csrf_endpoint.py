
from fastapi.testclient import TestClient

from app.main import app
from app.core.config import get_settings
from app.core.csrf import verify_csrf_token


def test_csrf_endpoint_returns_token():
    with TestClient(app) as client:
        response = client.get("/api/v1/security/csrf")

        assert response.status_code == 200

        data = response.json()

        assert "csrf_token" in data
        assert verify_csrf_token(data["csrf_token"])


def test_csrf_endpoint_sets_cookie():
    settings = get_settings()

    with TestClient(app) as client:
        response = client.get("/api/v1/security/csrf")

        cookie = response.cookies.get(
            settings.csrf_cookie_name
        )

        assert cookie is not None
        assert cookie == response.json()["csrf_token"]


def test_csrf_cookie_security_attributes():
    settings = get_settings()

    with TestClient(app) as client:
        response = client.get("/api/v1/security/csrf")

        cookie_header = response.headers.get(
            "set-cookie", ""
        )

        assert settings.csrf_cookie_name in cookie_header
        assert "httponly" in cookie_header.lower()
        assert "samesite=lax" in cookie_header.lower()
        assert "path=/" in cookie_header.lower()


def test_csrf_response_not_cached():
    with TestClient(app) as client:
        response = client.get("/api/v1/security/csrf")

        assert response.headers["cache-control"] == "no-store"
        assert response.headers["pragma"] == "no-cache"


def test_csrf_endpoint_generates_unique_tokens():
    with TestClient(app) as client:
        first = client.get("/api/v1/security/csrf")
        second = client.get("/api/v1/security/csrf")

        assert (
            first.json()["csrf_token"]
            != second.json()["csrf_token"]
        )
