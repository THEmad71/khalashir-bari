from fastapi.testclient import TestClient

from app.main import app


def test_root_endpoint():
    with TestClient(app) as client:
        response = client.get("/")

        assert response.status_code == 200

        data = response.json()

        assert data["message"] == "Welcome to Khalashir Bari API"
        assert data["version"] == "0.1.0"


def test_health_endpoint():
    with TestClient(app) as client:
        response = client.get("/health")

        assert response.status_code == 200

        data = response.json()

        assert data["status"] == "ok"
        assert data["service"] == "khalashir-bari-backend"


def test_organization_endpoint():
    with TestClient(app) as client:
        response = client.get("/api/v1/public/organization")

        assert response.status_code == 200

        data = response.json()

        assert data["name_bn"] == "খালাছির বাড়ি উন্নয়নমূলক সংগঠন"
        assert data["name_en"] == "Khalashir Bari Development Organization"


def test_not_found_endpoint():
    with TestClient(app) as client:
        response = client.get("/non-existing-route")

        assert response.status_code == 404
def test_readiness_success(monkeypatch):
    monkeypatch.setattr(
        "app.main.is_database_ready",
        lambda: True,
    )

    with TestClient(app) as client:
        response = client.get("/ready")

        assert response.status_code == 200

        assert response.json() == {
            "status": "ready",
            "database": "connected",
        }


def test_readiness_failure(monkeypatch):
    monkeypatch.setattr(
        "app.main.is_database_ready",
        lambda: False,
    )

    with TestClient(app) as client:
        response = client.get("/ready")

        assert response.status_code == 503

        assert response.json() == {
            "status": "not_ready",
            "database": "unavailable",
        }