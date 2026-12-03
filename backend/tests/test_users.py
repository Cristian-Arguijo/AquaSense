from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import db as db_module
from app.db import Base, get_db
from app.main import app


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
    yield client
    client.close()
    app.dependency_overrides.clear()
    engine.dispose()


def session(client: TestClient, email: str, name: str = "Ana", method: str = "email") -> dict:
    response = client.post("/api/auth/demo-session", json={"name": name, "email": email, "authMethod": method})
    assert response.status_code == 200, response.text
    return response.json()


def link_body(device: str = "AQS-000123", tank: str = "tank-a") -> dict:
    return {
        "deviceId": device, "tankId": tank, "name": "Cisterna", "capacityLiters": 1000,
        "usableHeightCm": 120, "lowThresholdPercent": 20,
    }


def test_demo_session_creates_and_recovers_the_same_user(api_client: TestClient) -> None:
    first = session(api_client, "Ana@Example.com")
    again = session(api_client, "ana@example.com", name="Ana María")
    assert first["token"] and first["tanks"] == []
    assert again["user"]["id"] == first["user"]["id"] and again["token"] == first["token"]
    assert again["user"]["name"] == "Ana María"


def test_demo_session_validates_input(api_client: TestClient) -> None:
    bad_email = api_client.post("/api/auth/demo-session", json={"name": "Ana", "email": "no-es-correo", "authMethod": "email"})
    bad_method = api_client.post("/api/auth/demo-session", json={"name": "Ana", "email": "a@b.co", "authMethod": "password"})
    assert bad_email.status_code == bad_method.status_code == 422


def test_user_links_device_without_admin_key_and_gets_the_tank_back(api_client: TestClient) -> None:
    ana = session(api_client, "ana@example.com")
    headers = {"x-user-token": ana["token"]}
    assert api_client.post("/api/devices/link", headers=headers, json=link_body()).status_code == 200

    # la misma cuenta en otro celular: vuelve a abrir sesión y recupera su tanque con el sensor
    other_phone = session(api_client, "ana@example.com")
    assert [t["tankId"] for t in other_phone["tanks"]] == ["tank-a"]
    assert other_phone["tanks"][0]["deviceId"] == "AQS-000123"
    assert other_phone["tanks"][0]["usableHeightCm"] == 120

    listed = api_client.get("/api/tanks", headers=headers)
    assert listed.status_code == 200 and [t["tankId"] for t in listed.json()] == ["tank-a"]
    assert api_client.get("/api/tanks/tank-a/level", headers=headers).status_code == 200
    assert api_client.get("/api/tanks/tank-a/readings", headers=headers).status_code == 200


def test_a_user_cannot_see_or_take_another_users_tank(api_client: TestClient) -> None:
    ana = {"x-user-token": session(api_client, "ana@example.com")["token"]}
    luis = {"x-user-token": session(api_client, "luis@example.com", name="Luis")["token"]}
    assert api_client.post("/api/devices/link", headers=ana, json=link_body()).status_code == 200

    assert api_client.get("/api/tanks/tank-a/level", headers=luis).status_code == 403
    assert api_client.get("/api/tanks/tank-a/readings", headers=luis).status_code == 403
    assert api_client.get("/api/tanks", headers=luis).json() == []
    # ni reclamar el tanque de otro ni mover su dispositivo
    assert api_client.post("/api/devices/link", headers=luis, json=link_body()).status_code == 403
    assert api_client.post("/api/devices/link", headers=luis, json=link_body(tank="tank-b")).status_code == 409


def test_requests_without_credentials_or_with_a_bad_token_are_rejected(api_client: TestClient) -> None:
    assert api_client.post("/api/devices/link", json=link_body()).status_code == 401
    assert api_client.post("/api/devices/link", headers={"x-user-token": "falso"}, json=link_body()).status_code == 401
    assert api_client.get("/api/tanks").status_code == 401
    assert api_client.get("/api/tanks/tank-a/level", headers={"x-user-token": "falso"}).status_code == 401


def test_admin_and_app_keys_still_work_for_curl_and_legacy_clients(api_client: TestClient) -> None:
    assert api_client.post("/api/devices/link", headers={"x-admin-key": "admin-test"}, json=link_body()).status_code == 200
    assert api_client.get("/api/tanks/tank-a/level", headers={"x-app-key": "app-test"}).status_code == 200
    # un tanque creado con la llave de administrador no tiene dueño: ningún usuario lo ve
    ana = {"x-user-token": session(api_client, "ana@example.com")["token"]}
    assert api_client.get("/api/tanks/tank-a/level", headers=ana).status_code == 403
    assert len(api_client.get("/api/tanks", headers={"x-app-key": "app-test"}).json()) == 1


def test_ensure_schema_adds_user_id_to_an_existing_database(monkeypatch: pytest.MonkeyPatch) -> None:
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    with engine.begin() as connection:  # tabla "tanks" como la de la versión anterior (sin user_id)
        connection.execute(text(
            "CREATE TABLE tanks (id VARCHAR(100) PRIMARY KEY, name VARCHAR(160) NOT NULL, capacity_liters INTEGER NOT NULL, "
            "usable_height_cm FLOAT NOT NULL, low_threshold_percent FLOAT NOT NULL, created_at DATETIME)"
        ))
        connection.execute(text("INSERT INTO tanks VALUES ('tank-1', 'Vieja', 1000, 120, 20, NULL)"))
    monkeypatch.setattr(db_module, "engine", engine)

    db_module.ensure_schema()
    db_module.ensure_schema()  # idempotente

    assert "user_id" in {column["name"] for column in inspect(engine).get_columns("tanks")}
    assert "users" in inspect(engine).get_table_names()
    with engine.connect() as connection:
        assert connection.execute(text("SELECT name, user_id FROM tanks")).one() == ("Vieja", None)
    engine.dispose()
