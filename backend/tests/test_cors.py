
from fastapi.testclient import TestClient

from app.main import app
from app.core.config import get_settings


def test_cors_allows_trusted_origin():
    settings = get_settings()

    with TestClient(app) as client:
        response = client.options(
            "/api/v1/auth/login",
            headers={
                "Origin": settings.frontend_origins[0],
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": (
                    "content-type,x-csrf-token"
                ),
            },
        )

        assert response.status_code == 200

        assert (
            response.headers["access-control-allow-origin"]
            == settings.frontend_origins[0]
        )

        assert (
            response.headers["access-control-allow-credentials"]
            == "true"
        )


def test_cors_rejects_untrusted_origin():
    with TestClient(app) as client:
        response = client.options(
            "/api/v1/auth/login",
            headers={
                "Origin": "https://malicious.example",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": (
                    "content-type,x-csrf-token"
                ),
            },
        )

        assert (
            "access-control-allow-origin"
            not in response.headers
        )


def test_cors_allows_csrf_header():
    settings = get_settings()

    with TestClient(app) as client:
        response = client.options(
            "/api/v1/auth/login",
            headers={
                "Origin": settings.frontend_origins[0],
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "x-csrf-token",
            },
        )

        assert response.status_code == 200

        allowed_headers = response.headers[
            "access-control-allow-headers"
        ].lower()

        assert "x-csrf-token" in allowed_headers
