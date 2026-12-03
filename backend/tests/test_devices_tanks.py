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
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def override_db():
        with factory() as db:
            yield db

    app.dependency_overrides[get_db] = override_db
    monkeypatch.setattr("app.security.settings", SimpleNamespace(admin_key="admin-test", app_api_key="app-test"))
    monkeypatch.setattr("app.routers.tanks.settings", SimpleNamespace(sensor_online_minutes=2))
    client = TestClient(app)
    yield client, factory
    client.close()
    app.dependency_overrides.clear()
    engine.dispose()


LINK_BODY = {
    "deviceId": "AQS-000123", "tankId": "tank-1", "name": "Cisterna casa",
    "capacityLiters": 1000, "usableHeightCm": 120, "lowThresholdPercent": 20,
}


def test_link_is_idempotent_and_rejects_other_tank(api_client) -> None:
    client, factory = api_client
    headers = {"x-admin-key": "admin-test"}
    first = client.post("/api/devices/link", headers=headers, json=LINK_BODY)
    second = client.post("/api/devices/link", headers=headers, json=LINK_BODY)
    assert first.status_code == second.status_code == 200
    with factory() as db:
        assert len(list(db.scalars(select(Tank)))) == 1
        assert len(list(db.scalars(select(Device)))) == 1

    conflict_body = {**LINK_BODY, "tankId": "tank-2"}
    conflict = client.post("/api/devices/link", headers=headers, json=conflict_body)
    assert conflict.status_code == 409
    assert conflict.json()["code"] == "DEVICE_ALREADY_LINKED"


def test_link_requires_admin_key(api_client) -> None:
    client, _ = api_client
    response = client.post("/api/devices/link", json=LINK_BODY)
    assert response.status_code == 401
    assert response.json()["code"] == "UNAUTHORIZED"


def test_level_reports_latest_reading_and_sensor_status(api_client) -> None:
    client, factory = api_client
    assert client.post("/api/devices/link", headers={"x-admin-key": "admin-test"}, json=LINK_BODY).status_code == 200
    with factory() as db:
        db.add(Reading(device_id="AQS-000123", distance_cm=45.6, level_cm=74.4,
                       percent=62.0, liters=620, created_at=datetime.now(timezone.utc)))
        db.commit()

    response = client.get("/api/tanks/tank-1/level", headers={"x-app-key": "app-test"})
    assert response.status_code == 200
    assert response.json()["tankId"] == "tank-1"
    assert response.json()["percent"] == 62.0
    assert response.json()["liters"] == 620
    assert response.json()["distanceCm"] == 45.6
    assert response.json()["sensorOnline"] is True


def test_level_empty_and_missing_tank(api_client) -> None:
    client, _ = api_client
    headers = {"x-admin-key": "admin-test"}
    client.post("/api/devices/link", headers=headers, json=LINK_BODY)
    headers = {"x-app-key": "app-test"}
    empty = client.get("/api/tanks/tank-1/level", headers=headers)
    assert empty.json() == {
        "tankId": "tank-1", "percent": 0.0, "liters": 0, "distanceCm": None,
        "serviceState": "sin_agua", "lastReadingAt": None, "sensorOnline": False, "unreadAlertsCount": 0,
    }
    missing = client.get("/api/tanks/no-existe/level", headers=headers)
    assert missing.status_code == 404
    assert missing.json()["code"] == "TANK_NOT_FOUND"
