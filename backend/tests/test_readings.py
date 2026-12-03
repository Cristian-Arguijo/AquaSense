from datetime import datetime, timezone
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import Base, get_db
from app.main import app
from app.models import Device, Reading, Tank


@pytest.fixture
def api_client(monkeypatch: pytest.MonkeyPatch):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    test_session_factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def override_get_db():
        with test_session_factory() as db:
            yield db

    app.dependency_overrides[get_db] = override_get_db
    monkeypatch.setattr(
        "app.security.settings",
        SimpleNamespace(device_token_map={"AQS-000123": "test-token"}),
    )
    client = TestClient(app)
    yield client, test_session_factory
    client.close()
    app.dependency_overrides.clear()
    engine.dispose()


def link_test_device(session_factory) -> None:
    with session_factory() as db:
        db.add(Tank(
            id="tank-1",
            name="Cisterna casa",
            capacity_liters=1000,
            usable_height_cm=120,
            low_threshold_percent=20,
        ))
        db.add(Device(device_id="AQS-000123", tank_id="tank-1"))
        db.add_all([
            Reading(
                device_id="AQS-000123",
                distance_cm=40,
                level_cm=80,
                percent=66.7,
                liters=667,
                created_at=datetime(2026, 12, 2, 12, 0, tzinfo=timezone.utc),
            ),
            Reading(
                device_id="AQS-000123",
                distance_cm=50,
                level_cm=70,
                percent=58.3,
                liters=583,
                created_at=datetime(2026, 12, 2, 12, 0, 1, tzinfo=timezone.utc),
            ),
        ])
        db.commit()


def test_post_reading_authenticates_smooths_and_keeps_raw_distance(api_client) -> None:
    client, session_factory = api_client
    link_test_device(session_factory)

    response = client.post(
        "/api/readings",
        headers={"x-device-token": "test-token"},
        json={"deviceId": "AQS-000123", "distanceCm": 60},
    )

    assert response.status_code == 201
    payload = response.json()
    assert payload["deviceId"] == "AQS-000123"
    assert payload["distanceCm"] == 60
    assert payload["levelCm"] == 70
    assert payload["percent"] == 58.3
    assert payload["liters"] == 583
    assert payload["message"] == "Lectura recibida y guardada."
    # UTC válido en ISO 8601: según la versión de pydantic se serializa como "Z" o como "+00:00"
    assert payload["createdAt"].endswith(("Z", "+00:00"))

    with session_factory() as db:
        saved = db.scalar(select(Reading).where(Reading.id == payload["readingId"]))
        assert saved is not None
        assert saved.distance_cm == 60  # La distancia cruda no se sustituye por el promedio.
        assert saved.percent == 58.3


def test_post_reading_rejects_invalid_device_token(api_client) -> None:
    client, _ = api_client

    response = client.post(
        "/api/readings",
        headers={"x-device-token": "wrong-token"},
        json={"deviceId": "AQS-000123", "distanceCm": 87.5},
    )

    assert response.status_code == 401
    assert response.json() == {
        "code": "UNAUTHORIZED",
        "message": "La solicitud no está autorizada.",
    }


def test_post_reading_returns_404_for_unlinked_device(api_client) -> None:
    client, _ = api_client

    response = client.post(
        "/api/readings",
        headers={"x-device-token": "test-token"},
        json={"deviceId": "AQS-000123", "distanceCm": 87.5},
    )

    assert response.status_code == 404
    assert response.json()["code"] == "DEVICE_NOT_LINKED"


@pytest.mark.parametrize(
    "body",
    [
        {"deviceId": "  ", "distanceCm": 10},
        {"deviceId": "AQS-000123", "distanceCm": -0.1},
        {"deviceId": "AQS-000123", "distanceCm": 1000.1},
    ],
)
def test_post_reading_validates_body(body, api_client) -> None:
    client, _ = api_client

    response = client.post(
        "/api/readings",
        headers={"x-device-token": "test-token"},
        json=body,
    )

    assert response.status_code == 422
    assert response.json()["code"] == "VALIDATION_ERROR"
