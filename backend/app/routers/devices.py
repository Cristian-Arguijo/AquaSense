from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Device, Tank
from app.schemas import DeviceLinkCreate, DeviceLinkResponse
from app.security import Principal, ensure_tank_access, link_principal

router = APIRouter(prefix="/api/devices", tags=["devices"])


@router.post("/link", response_model=DeviceLinkResponse)
def link_device(
    payload: DeviceLinkCreate,
    db: Annotated[Session, Depends(get_db)],
    principal: Annotated[Principal, Depends(link_principal)],
) -> DeviceLinkResponse:
    device = db.get(Device, payload.device_id)
    if device is not None and device.tank_id != payload.tank_id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "DEVICE_ALREADY_LINKED", "message": "El dispositivo ya está vinculado a otro tanque."},
        )

    tank = db.get(Tank, payload.tank_id)
    if tank is not None:
        ensure_tank_access(principal, tank)  # un usuario no puede tocar el tanque de otro
    if tank is None:
        tank = Tank(
            id=payload.tank_id,
            user_id=principal.user.id if principal.user else None,
            name=payload.name,
            capacity_liters=payload.capacity_liters,
            usable_height_cm=payload.usable_height_cm,
            low_threshold_percent=payload.low_threshold_percent,
        )
        db.add(tank)
    else:
        tank.name = payload.name
        tank.capacity_liters = payload.capacity_liters
        tank.usable_height_cm = payload.usable_height_cm
        tank.low_threshold_percent = payload.low_threshold_percent

    if device is None:
        other_device = db.scalar(select(Device).where(Device.tank_id == payload.tank_id))
        if other_device is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "TANK_ALREADY_LINKED", "message": "El tanque ya está vinculado a otro dispositivo."},
            )
        db.add(Device(device_id=payload.device_id, tank_id=payload.tank_id))

    db.commit()
    return DeviceLinkResponse(deviceId=payload.device_id, tankId=payload.tank_id, message="Dispositivo vinculado correctamente.")
