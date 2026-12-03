import secrets
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Device, Tank, User
from app.schemas import DemoSessionCreate, DemoSessionResponse, TankSummary, UserResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])


def tank_summary(tank: Tank, device: Device | None) -> TankSummary:
    return TankSummary(
        tankId=tank.id, name=tank.name, capacityLiters=tank.capacity_liters, usableHeightCm=tank.usable_height_cm,
        lowThresholdPercent=tank.low_threshold_percent, deviceId=device.device_id if device else None,
    )


def tanks_of(db: Session, user: User) -> list[TankSummary]:
    tanks = db.scalars(select(Tank).where(Tank.user_id == user.id).order_by(Tank.created_at, Tank.id))
    return [tank_summary(tank, db.scalar(select(Device).where(Device.tank_id == tank.id))) for tank in tanks]


@router.post("/demo-session", response_model=DemoSessionResponse)
def demo_session(payload: DemoSessionCreate, db: Annotated[Session, Depends(get_db)]) -> DemoSessionResponse:
    """Abre (o recupera) la sesión de una persona por su correo y devuelve su token y sus tanques.

    SESIÓN SIMULADA, solo para el prototipo: no pide contraseña ni verifica el correo, así que quien conozca un
    correo obtiene el token de esa cuenta. Es el único punto que habrá que reemplazar por un inicio de sesión real
    (contraseña, OAuth de Google, etc.); el resto de la API ya trabaja con el token del usuario.
    """
    email = payload.email.lower()
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(
            id=str(uuid.uuid4()), name=payload.name, email=email,
            auth_method=payload.auth_method, token=secrets.token_urlsafe(32),
        )
        db.add(user)
    else:
        user.name = payload.name
    db.commit()
    return DemoSessionResponse(
        user=UserResponse(id=user.id, name=user.name, email=user.email, authMethod=user.auth_method),
        token=user.token,
        tanks=tanks_of(db, user),
    )
