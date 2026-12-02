import hmac
import logging

from fastapi import Header, HTTPException, status

from app.config import settings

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
