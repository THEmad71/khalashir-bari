
import pytest

from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.main import app
from app.core.csrf import generate_csrf_token
from app.core.config import get_settings


@pytest.fixture
def client():
    return TestClient(app)


def test_csrf_rejects_missing_token(client):
    response = client.post(
        "/api/v1/auth/logout",
        headers={"Origin": "http://localhost:3000"},
    )

    assert response.status_code == 403


def test_csrf_rejects_untrusted_origin(client):
    token = generate_csrf_token()

    response = client.post(
        "/api/v1/auth/logout",
        headers={
            "Origin": "https://malicious.example",
            "X-CSRF-Token": token,
        },
        cookies={"kb_csrf": token},
    )

    assert response.status_code == 403


def test_csrf_rejects_mismatched_tokens(client):
    first_token = generate_csrf_token()
    second_token = generate_csrf_token()

    response = client.post(
        "/api/v1/auth/logout",
        headers={
            "Origin": "http://localhost:3000",
            "X-CSRF-Token": second_token,
        },
        cookies={"kb_csrf": first_token},
    )

    assert response.status_code == 403


def test_csrf_rejects_invalid_signature(client):
    response = client.post(
        "/api/v1/auth/logout",
        headers={
            "Origin": "http://localhost:3000",
            "X-CSRF-Token": "a" * 64 + "." + "b" * 64,
        },
        cookies={
            "kb_csrf": "a" * 64 + "." + "b" * 64
        },
    )

    assert response.status_code == 403
