from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.models import Device, Reading, Tank
from app.schemas import TankLevelResponse, TankReadingResponse
from app.security import require_app_key
from app.services.service_state import determine_service_state

router = APIRouter(prefix="/api/tanks", tags=["tanks"], dependencies=[Depends(require_app_key)])


def _utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def _tank_or_404(db: Session, tank_id: str) -> Tank:
    tank = db.get(Tank, tank_id)
    if tank is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "TANK_NOT_FOUND", "message": "No se encontró el tanque solicitado."},
        )
    return tank


@router.get("/{tank_id}/level", response_model=TankLevelResponse)
def get_tank_level(tank_id: str, db: Annotated[Session, Depends(get_db)]) -> TankLevelResponse:
    tank = _tank_or_404(db, tank_id)
    device = db.scalar(select(Device).where(Device.tank_id == tank.id))
    readings: list[Reading] = []
    if device is not None:
        readings = list(db.scalars(
            select(Reading)
            .where(Reading.device_id == device.device_id)
            .order_by(Reading.created_at.desc(), Reading.id.desc())
            .limit(3)
        ))
    if not readings:
        return TankLevelResponse(
            tankId=tank.id, percent=0.0, liters=0, distanceCm=None,
            serviceState="sin_agua", lastReadingAt=None, sensorOnline=False,
        )

    latest = readings[0]
    timestamp = _utc(latest.created_at)
    online = timestamp >= datetime.now(timezone.utc) - timedelta(minutes=settings.sensor_online_minutes)
    return TankLevelResponse(
        tankId=tank.id,
        percent=latest.percent,
        liters=latest.liters,
        distanceCm=latest.distance_cm,
        serviceState=determine_service_state(list(reversed(readings))),
        lastReadingAt=timestamp,
        sensorOnline=online,
    )


@router.get("/{tank_id}/readings", response_model=list[TankReadingResponse])
def get_tank_readings(
    tank_id: str,
    db: Annotated[Session, Depends(get_db)],
    from_: Annotated[datetime | None, Query(alias="from")] = None,
    to: datetime | None = None,
    limit: Annotated[int, Query(ge=1, le=500)] = 50,
) -> list[TankReadingResponse]:
    tank = _tank_or_404(db, tank_id)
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
