import logging
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.models import Device, Reading
from app.schemas import ReadingAccepted, ReadingCreate
from app.security import verify_device_token
from app.services.alerts import process_reading
from app.services.conversion import convert_distance, moving_average_distance
from app.services.events import DetectionParams

router = APIRouter(prefix="/api", tags=["readings"])
logger = logging.getLogger("aquasense.readings")


@router.post("/readings", response_model=ReadingAccepted, status_code=status.HTTP_201_CREATED)
def receive_reading(
    payload: ReadingCreate,
    x_device_token: Annotated[str | None, Header(alias="x-device-token")] = None,
    db: Session = Depends(get_db),
) -> ReadingAccepted:
    verify_device_token(payload.device_id, x_device_token)

    device = db.scalar(select(Device).where(Device.device_id == payload.device_id))
    if device is None:
        logger.warning("Lectura rechazada deviceId=%s: dispositivo no vinculado", payload.device_id)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "code": "DEVICE_NOT_LINKED",
                "message": "El dispositivo no está vinculado a un tanque.",
            },
        )

    tank = device.tank
    previous_distances = list(
        db.scalars(
            select(Reading.distance_cm)
            .where(Reading.device_id == payload.device_id)
            .order_by(Reading.created_at.desc(), Reading.id.desc())
            .limit(2)
        )
    )
    smoothed_distance = moving_average_distance(previous_distances, payload.distance_cm)
    calculated = convert_distance(smoothed_distance, tank.usable_height_cm, tank.capacity_liters)

    reading = Reading(
        device_id=payload.device_id,
        distance_cm=payload.distance_cm,  # Se conserva la medición cruda.
        level_cm=calculated.level_cm,
        percent=calculated.percent,
        liters=calculated.liters,
    )
    db.add(reading)
    # Detección de llegada / nivel bajo / tanque lleno en la MISMA petición (no hay tareas diferidas), con el nivel
    # suavizado. Una distancia imposible para este tanque (mayor que su altura útil + 5 %) se guarda pero no cuenta.
    if payload.distance_cm <= tank.usable_height_cm * 1.05:
        process_reading(db, tank, calculated.percent, calculated.liters, datetime.now(timezone.utc), DetectionParams.from_settings(settings))
    else:
        logger.warning("Lectura fuera de rango físico deviceId=%s distancia=%.1f cm: no se usa para detectar eventos", payload.device_id, payload.distance_cm)
    db.commit()
    db.refresh(reading)

    created_at = reading.created_at
    if created_at.tzinfo is None:
        # SQLite devuelve CURRENT_TIMESTAMP sin tzinfo; su valor está en UTC.
        created_at = created_at.replace(tzinfo=timezone.utc)
    else:
        created_at = created_at.astimezone(timezone.utc)

    logger.info(
        "Lectura recibida deviceId=%s distancia=%.1f cm nivel=%.1f cm porcentaje=%.1f%% litros=%d",
        payload.device_id,
        payload.distance_cm,
        calculated.level_cm,
        calculated.percent,
        calculated.liters,
    )

    return ReadingAccepted(
        readingId=reading.id,
        deviceId=reading.device_id,
        distanceCm=reading.distance_cm,
        levelCm=reading.level_cm,
        percent=reading.percent,
        liters=reading.liters,
        createdAt=created_at,
        message="Lectura recibida y guardada.",
    )
