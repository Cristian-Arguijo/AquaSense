import hmac
import logging
from dataclasses import dataclass
from typing import Annotated, Literal

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.models import Tank, User

logger = logging.getLogger("aquasense.security")


def _matches(expected: str, supplied: str | None) -> bool:
    if not expected or not supplied:
        return False
    return hmac.compare_digest(expected.encode("utf-8"), supplied.encode("utf-8"))


def _reject(code: str, message: str, http_status: int = status.HTTP_401_UNAUTHORIZED) -> None:
    raise HTTPException(status_code=http_status, detail={"code": code, "message": message})


def require_admin_key(x_admin_key: str | None = Header(default=None)) -> None:
    if not _matches(settings.admin_key, x_admin_key):
        logger.warning("Autenticación administrativa rechazada")
        _reject("UNAUTHORIZED", "La solicitud no está autorizada.")


def require_app_key(x_app_key: str | None = Header(default=None)) -> None:
    if not _matches(settings.app_api_key, x_app_key):
        logger.warning("Autenticación de aplicación rechazada")
        _reject("UNAUTHORIZED", "La solicitud no está autorizada.")


def verify_device_token(device_id: str, supplied_token: str | None) -> None:
    expected = settings.device_token_map.get(device_id)
    if not _matches(expected or "", supplied_token):
        _reject("UNAUTHORIZED", "La solicitud no está autorizada.")


@dataclass(frozen=True)
class Principal:
    """Quién hace la petición: administrador (llave), app antigua (llave de lectura) o un usuario con token."""

    kind: Literal["admin", "app", "user"]
    user: User | None = None


def _user_for_token(db: Session, token: str | None) -> User | None:
    if not token:
        return None
    return db.scalar(select(User).where(User.token == token))


def link_principal(
    db: Annotated[Session, Depends(get_db)],
    x_admin_key: str | None = Header(default=None),
    x_user_token: str | None = Header(default=None),
) -> Principal:
    """Vincular dispositivos: la llave de administrador (curl) o un usuario con sesión (la app)."""
    if _matches(settings.admin_key, x_admin_key):
        return Principal("admin")
    user = _user_for_token(db, x_user_token)
    if user is not None:
        return Principal("user", user)
    logger.warning("Vinculación rechazada: sin llave de administrador ni sesión válida")
    _reject("UNAUTHORIZED", "La solicitud no está autorizada.")


# Escribir (marcar alertas, editar el tanque): la misma regla que vincular: llave de administrador o usuario con sesión.
write_principal = link_principal


def read_principal(
    db: Annotated[Session, Depends(get_db)],
    x_admin_key: str | None = Header(default=None),
    x_app_key: str | None = Header(default=None),
    x_user_token: str | None = Header(default=None),
) -> Principal:
    """Consultar tanques: sesión de usuario (la app) o las llaves de administrador / lectura (curl, pruebas)."""
    user = _user_for_token(db, x_user_token)
    if user is not None:
        return Principal("user", user)
    if _matches(settings.admin_key, x_admin_key):
        return Principal("admin")
    if _matches(settings.app_api_key, x_app_key):
        return Principal("app")
    logger.warning("Consulta rechazada: sin sesión ni llave válida")
    _reject("UNAUTHORIZED", "La solicitud no está autorizada.")


def ensure_tank_access(principal: Principal, tank: Tank) -> None:
    """Un usuario solo toca sus tanques; las llaves (admin / app) acceden a todos."""
    if principal.kind == "user" and (principal.user is None or tank.user_id != principal.user.id):
        _reject("FORBIDDEN", "No tienes acceso a este tanque.", status.HTTP_403_FORBIDDEN)
