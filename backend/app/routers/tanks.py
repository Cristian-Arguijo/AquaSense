from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.models import Alert, Device, Reading, Tank, TankDetectionState
from app.routers.auth import tank_summary
from app.schemas import TankLevelResponse, TankPatch, TankReadingResponse, TankSummary
from app.security import Principal, ensure_tank_access, read_principal, write_principal
from app.services.service_state import determine_service_state

router = APIRouter(prefix="/api/tanks", tags=["tanks"])


def _utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def _tank_or_404(db: Session, tank_id: str, principal: Principal) -> Tank:
    tank = db.get(Tank, tank_id)
    if tank is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "TANK_NOT_FOUND", "message": "No se encontró el tanque solicitado."},
        )
    ensure_tank_access(principal, tank)
    return tank


@router.get("", response_model=list[TankSummary])
def list_tanks(
    db: Annotated[Session, Depends(get_db)],
    principal: Annotated[Principal, Depends(read_principal)],
) -> list[TankSummary]:
    """Tanques del usuario con sesión (con las llaves de administrador / lectura, todos)."""
    query = select(Tank).order_by(Tank.created_at, Tank.id)
    if principal.user is not None:
        query = query.where(Tank.user_id == principal.user.id)
    return [tank_summary(tank, db.scalar(select(Device).where(Device.tank_id == tank.id))) for tank in db.scalars(query)]


@router.get("/{tank_id}/level", response_model=TankLevelResponse)
def get_tank_level(
    tank_id: str,
    db: Annotated[Session, Depends(get_db)],
    principal: Annotated[Principal, Depends(read_principal)],
) -> TankLevelResponse:
    tank = _tank_or_404(db, tank_id, principal)
    device = db.scalar(select(Device).where(Device.tank_id == tank.id))
    readings: list[Reading] = []
    if device is not None:
        readings = list(db.scalars(
            select(Reading)
            .where(Reading.device_id == device.device_id)
            .order_by(Reading.created_at.desc(), Reading.id.desc())
            .limit(3)
        ))
    unread = db.scalar(select(func.count()).select_from(Alert).where(Alert.tank_id == tank.id, Alert.read.is_(False))) or 0
    if not readings:
        return TankLevelResponse(
            tankId=tank.id, percent=0.0, liters=0, distanceCm=None,
            serviceState="sin_agua", lastReadingAt=None, sensorOnline=False, unreadAlertsCount=unread,
        )
    # El estado del servicio sale del detector (se guarda al procesar cada lectura). Si el tanque aún no tiene estado
    # (datos anteriores al detector) se usa la estimación antigua.
    detection = db.get(TankDetectionState, tank.id)

    latest = readings[0]
    timestamp = _utc(latest.created_at)
    online = timestamp >= datetime.now(timezone.utc) - timedelta(minutes=settings.sensor_online_minutes)
    return TankLevelResponse(
        tankId=tank.id,
        percent=latest.percent,
        liters=latest.liters,
        distanceCm=latest.distance_cm,
        serviceState=detection.service_state if detection is not None else determine_service_state(list(reversed(readings))),
        lastReadingAt=timestamp,
        sensorOnline=online,
        unreadAlertsCount=unread,
    )


@router.get("/{tank_id}/readings", response_model=list[TankReadingResponse])
def get_tank_readings(
    tank_id: str,
    db: Annotated[Session, Depends(get_db)],
    principal: Annotated[Principal, Depends(read_principal)],
    from_: Annotated[datetime | None, Query(alias="from")] = None,
    to: datetime | None = None,
    limit: Annotated[int, Query(ge=1, le=500)] = 50,
) -> list[TankReadingResponse]:
    tank = _tank_or_404(db, tank_id, principal)
    device = db.scalar(select(Device).where(Device.tank_id == tank.id))
    if device is None:
        return []
    query = select(Reading).where(Reading.device_id == device.device_id)
    if from_ is not None:
        query = query.where(Reading.created_at >= _utc(from_))
    if to is not None:
        query = query.where(Reading.created_at <= _utc(to))
    readings = db.scalars(query.order_by(Reading.created_at.desc(), Reading.id.desc()).limit(limit))
    return [
        TankReadingResponse(
            readingId=item.id, deviceId=item.device_id, distanceCm=item.distance_cm,
            levelCm=item.level_cm, percent=item.percent, liters=item.liters,
            createdAt=_utc(item.created_at),
        )
        for item in readings
    ]


@router.patch("/{tank_id}", response_model=TankSummary)
def update_tank(
    tank_id: str,
    payload: TankPatch,
    db: Annotated[Session, Depends(get_db)],
    principal: Annotated[Principal, Depends(write_principal)],
) -> TankSummary:
    """Edita el umbral de nivel bajo (5 a 90 %) o el nombre. El detector usa el valor guardado aquí."""
    tank = _tank_or_404(db, tank_id, principal)
    if payload.name is not None:
        tank.name = payload.name
    if payload.low_threshold_percent is not None:
        tank.low_threshold_percent = payload.low_threshold_percent
    db.commit()
    return tank_summary(tank, db.scalar(select(Device).where(Device.tank_id == tank.id)))
