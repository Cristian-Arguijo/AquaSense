"""Alertas y llegadas de punta a punta: lecturas del ESP32 → alertas y llegadas → consulta con token de usuario."""

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import Base, get_db
from app.main import app
from app.models import Alert, Reading, ServiceArrival

DEVICE_TOKEN = "token-esp32"


@pytest.fixture
def api_client(monkeypatch: pytest.MonkeyPatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def override_db():
        with factory() as db:
            yield db

    app.dependency_overrides[get_db] = override_db
    monkeypatch.setattr(
        "app.security.settings",
        SimpleNamespace(admin_key="admin-test", app_api_key="app-test", device_token_map={"AQS-000123": DEVICE_TOKEN}),
    )
    monkeypatch.setattr("app.routers.tanks.settings", SimpleNamespace(sensor_online_minutes=2))
    client = TestClient(app)
    yield client, factory
    client.close()
    app.dependency_overrides.clear()
    engine.dispose()


def login(client: TestClient, email: str = "ana@example.com") -> dict[str, str]:
    body = {"name": "Ana", "email": email, "authMethod": "email"}
    return {"x-user-token": client.post("/api/auth/demo-session", json=body).json()["token"]}


def link(client: TestClient, headers: dict[str, str], tank: str = "tank-a", device: str = "AQS-000123") -> None:
    # altura útil 100 cm y 1000 L: el porcentaje es 100 - distancia, y los litros, 10 por punto
    body = {"deviceId": device, "tankId": tank, "name": "Cisterna", "capacityLiters": 1000, "usableHeightCm": 100, "lowThresholdPercent": 20}
    assert client.post("/api/devices/link", headers=headers, json=body).status_code == 200


def send(client: TestClient, *distances: float, device: str = "AQS-000123") -> dict:
    """Envía lecturas como el ESP32 y devuelve la respuesta de la última."""
    response = {}
    for distance in distances:
        reply = client.post("/api/readings", headers={"x-device-token": DEVICE_TOKEN}, json={"deviceId": device, "distanceCm": distance})
        assert reply.status_code == 201, reply.text
        response = reply.json()
    return response


def alerts(client: TestClient, headers: dict[str, str], tank: str = "tank-a", query: str = "") -> list[dict]:
    reply = client.get(f"/api/tanks/{tank}/alerts{query}", headers=headers)
    assert reply.status_code == 200, reply.text
    return reply.json()


def test_full_cycle_low_arrival_full_consumption_low(api_client) -> None:
    client, factory = api_client
    ana = login(client)
    link(client, ana)

    send(client, 90, 90, 90)  # 10 %: el tanque ya estaba bajo al empezar
    assert [a["type"] for a in alerts(client, ana)] == ["nivel_bajo"]

    send(client, 40)  # promedio móvil → 40 %... el nivel salta de 10 a 40: llegada del agua
    assert alerts(client, ana)[0]["type"] == "llegada"
    assert alerts(client, ana)[0]["message"].startswith("¡Llegó el agua! Tu tanque va en ")
    level = client.get("/api/tanks/tank-a/level", headers=ana).json()
    assert level["serviceState"] == "agua_llegando"

    send(client, 20, 10, 10, 5, 5, 5)  # sigue subiendo hasta 95 %: tanque lleno y cierre de la llegada
    types = [a["type"] for a in alerts(client, ana)]
    assert types == ["tanque_lleno", "llegada", "nivel_bajo"]
    level = client.get("/api/tanks/tank-a/level", headers=ana).json()
    assert level["serviceState"] == "tanque_lleno" and level["unreadAlertsCount"] == 3

    arrivals = client.get("/api/tanks/tank-a/arrivals", headers=ana).json()
    assert len(arrivals) == 1 and arrivals[0]["open"] is False
    assert arrivals[0]["litersGained"] == arrivals[0]["endLiters"] - arrivals[0]["startLiters"] > 0
    assert arrivals[0]["endedAt"] is not None

    send(client, 95, 95, 95)  # consumo hasta nivel bajo: una alerta nueva, no una por lectura
    assert [a["type"] for a in alerts(client, ana)].count("nivel_bajo") == 2
    send(client, 95)  # otra lectura bajo el umbral: sigue siendo una sola alerta
    assert [a["type"] for a in alerts(client, ana)].count("nivel_bajo") == 2

    with factory() as db:
        assert len(list(db.scalars(select(Alert)))) == 4 and len(list(db.scalars(select(ServiceArrival)))) == 1


def test_arrival_gained_liters_are_end_minus_start(api_client) -> None:
    client, _ = api_client
    ana = login(client)
    link(client, ana)
    send(client, 70, 70, 70)  # 30 % = 300 L
    send(client, 40, 20, 10, 10, 5, 5, 5)  # sube hasta 95 % = 950 L
    arrival = client.get("/api/tanks/tank-a/arrivals", headers=ana).json()[0]
    assert (arrival["startLiters"], arrival["endLiters"], arrival["litersGained"]) == (300, 950, 650)


def test_noise_creates_no_alerts_and_out_of_range_distances_are_ignored(api_client) -> None:
    client, _ = api_client
    ana = login(client)
    link(client, ana)
    send(client, 50, 50.3, 49.8, 50.2, 50.1, 49.9)
    assert alerts(client, ana) == []
    send(client, 500)  # distancia imposible para un tanque de 100 cm: se guarda, pero no dispara "nivel bajo"
    assert alerts(client, ana) == []


def test_mark_read_mark_all_and_filters(api_client) -> None:
    client, _ = api_client
    ana = login(client)
    link(client, ana)
    send(client, 90, 90, 90, 40, 20, 10, 10, 5, 5, 5)
    listed = alerts(client, ana)
    assert len(listed) == 3 and all(a["read"] is False for a in listed)

    first = listed[-1]  # la más antigua
    marked = client.post(f"/api/tanks/tank-a/alerts/{first['alertId']}/read", headers=ana)
    assert marked.status_code == 200 and marked.json()["read"] is True
    assert len(alerts(client, ana, query="?unread=true")) == 2
    assert client.get("/api/tanks/tank-a/level", headers=ana).json()["unreadAlertsCount"] == 2

    newer = alerts(client, ana, query=f"?since={listed[0]['createdAt']}")  # `since` es inclusivo
    assert [a["alertId"] for a in newer] == [listed[0]["alertId"]]
    assert len(alerts(client, ana, query="?limit=1")) == 1

    done = client.post("/api/tanks/tank-a/alerts/read-all", headers=ana)
    assert done.json() == {"updated": 2}
    assert alerts(client, ana, query="?unread=true") == []
    assert client.post("/api/tanks/tank-a/alerts/999/read", headers=ana).status_code == 404


def test_validation_of_query_limits(api_client) -> None:
    client, _ = api_client
    ana = login(client)
    link(client, ana)
    assert client.get("/api/tanks/tank-a/alerts?limit=201", headers=ana).status_code == 422
    assert client.get("/api/tanks/tank-a/arrivals?limit=0", headers=ana).status_code == 422
    assert client.get("/api/tanks/no-existe/alerts", headers=ana).status_code == 404


def test_invalid_token_gets_401_and_other_users_get_403(api_client) -> None:
    client, _ = api_client
    ana = login(client)
    luis = login(client, "luis@example.com")
    link(client, ana)
    send(client, 90, 90, 90)
    for path in ("alerts", "arrivals"):
        assert client.get(f"/api/tanks/tank-a/{path}", headers={"x-user-token": "falso"}).status_code == 401
        assert client.get(f"/api/tanks/tank-a/{path}").status_code == 401
        assert client.get(f"/api/tanks/tank-a/{path}", headers=luis).status_code == 403
    assert client.post("/api/tanks/tank-a/alerts/read-all", headers=luis).status_code == 403
    assert client.post("/api/tanks/tank-a/alerts/read-all").status_code == 401
    assert client.patch("/api/tanks/tank-a", headers=luis, json={"lowThresholdPercent": 30}).status_code == 403


def test_legacy_app_key_can_read_but_not_write(api_client) -> None:
    client, _ = api_client
    ana = login(client)
    link(client, ana)
    send(client, 90, 90, 90)
    key = {"x-app-key": "app-test"}
    assert len(alerts(client, key)) == 1
    assert client.post("/api/tanks/tank-a/alerts/read-all", headers=key).status_code == 401


def test_patch_threshold_is_validated_and_used_by_the_detector(api_client) -> None:
    client, _ = api_client
    ana = login(client)
    link(client, ana)
    for bad in (4, 91, "x"):
        assert client.patch("/api/tanks/tank-a", headers=ana, json={"lowThresholdPercent": bad}).status_code == 422
    assert client.patch("/api/tanks/tank-a", headers=ana, json={"otro": 1}).status_code == 422

    patched = client.patch("/api/tanks/tank-a", headers=ana, json={"lowThresholdPercent": 60, "name": "Principal"})
    assert patched.status_code == 200 and patched.json()["lowThresholdPercent"] == 60 and patched.json()["name"] == "Principal"
    send(client, 20, 20, 20)  # 80 %
    assert alerts(client, ana) == []
    send(client, 60, 60, 60)  # baja a 40 %: bajo el umbral nuevo (60 %), aunque estaría sobre el de 20 %
    assert [a["type"] for a in alerts(client, ana)] == ["nivel_bajo"]


def test_old_readings_without_detector_state_still_report_a_service_state(api_client) -> None:
    client, factory = api_client
    ana = login(client)
    link(client, ana)
    with factory() as db:  # lecturas guardadas antes de existir el detector
        for index, percent in enumerate((50.0, 55.0, 60.0)):
            db.add(Reading(device_id="AQS-000123", distance_cm=100 - percent, level_cm=percent, percent=percent, liters=int(percent * 10)))
        db.commit()
    level = client.get("/api/tanks/tank-a/level", headers=ana).json()
    assert level["serviceState"] == "agua_llegando" and level["unreadAlertsCount"] == 0
