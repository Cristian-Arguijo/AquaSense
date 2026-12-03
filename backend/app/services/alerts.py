"""Persistencia del detector: aplica `events.evaluate` a una lectura y guarda alertas, llegadas y estado."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models import Alert, ServiceArrival, Tank, TankDetectionState
from app.services.events import DetectionParams, DetectionState, alert_message, evaluate


def as_utc(value: datetime | None) -> datetime | None:
    """SQLite devuelve fechas sin zona horaria; en la base se guardan siempre en UTC."""
    if value is None:
        return None
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def _liters(percent: float, capacity_liters: int) -> int:
    return int(percent / 100.0 * capacity_liters + 0.5)  # mismo redondeo que services/conversion.py


def _to_state(row: TankDetectionState) -> DetectionState:
    return DetectionState(
        low_armed=row.low_armed,
        full_armed=row.full_armed,
        arrival_open=row.open_arrival_id is not None,
        peak_percent=row.peak_percent,
        peak_at=as_utc(row.peak_at),
        no_rise_count=row.no_rise_count,
        service_state=row.service_state,  # type: ignore[arg-type]
        recent=tuple(float(item) for item in row.recent_levels.split(",") if item),
    )


def process_reading(
    db: Session,
    tank: Tank,
    percent: float,
    liters: int,
    at: datetime,
    params: DetectionParams,
) -> list[Alert]:
    """Evalúa la lectura (nivel SUAVIZADO) y registra lo que ocurrió. No hace commit: lo hace quien guarda la lectura."""
    row = db.get(TankDetectionState, tank.id)
    if row is None:
        row = TankDetectionState(
            tank_id=tank.id, low_armed=True, full_armed=True, no_rise_count=0, service_state="sin_agua", recent_levels="",
        )
        db.add(row)
    result = evaluate(_to_state(row), percent, at, tank.low_threshold_percent, params)

    arrival = db.get(ServiceArrival, row.open_arrival_id) if row.open_arrival_id is not None else None
    created: list[Alert] = []
    for event in result.events:
        if event.kind == "llegada":
            start = _liters(event.start_percent if event.start_percent is not None else percent, tank.capacity_liters)
            arrival = ServiceArrival(tank_id=tank.id, started_at=at, start_liters=start)
            db.add(arrival)
            db.flush()  # necesita su id para enlazarla con el estado
        elif event.kind == "llegada_fin":
            if arrival is not None:
                end = _liters(event.end_percent if event.end_percent is not None else percent, tank.capacity_liters)
                arrival.ended_at = event.ended_at or at
                arrival.end_liters = end
                arrival.liters_gained = max(0, end - arrival.start_liters)
                arrival = None
            continue
        alert = Alert(
            tank_id=tank.id, type=event.kind, created_at=at, level_percent=percent, liters=liters,
            message=alert_message(event.kind, percent, liters), read=False,
        )
        db.add(alert)
        created.append(alert)

    state = result.state
    row.low_armed = state.low_armed
    row.full_armed = state.full_armed
    row.open_arrival_id = arrival.id if (state.arrival_open and arrival is not None) else None
    row.peak_percent = state.peak_percent
    row.peak_at = state.peak_at
    row.no_rise_count = state.no_rise_count
    row.service_state = state.service_state
    row.recent_levels = ",".join(f"{value:.2f}" for value in state.recent)
    return created
