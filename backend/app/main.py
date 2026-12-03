import logging
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.config import settings
from app.db import ensure_schema
from app.middleware import RequestSizeLimitMiddleware
from app.routers import alerts, auth, devices, health, readings, tanks
from app import models as _models  # Registra las tablas en Base.metadata.

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("aquasense.api")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
    ensure_schema()
    yield


app = FastAPI(title=settings.app_name, version="0.1.0", lifespan=lifespan)
app.add_middleware(RequestSizeLimitMiddleware, max_bytes=settings.max_request_body_bytes)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "x-admin-key", "x-app-key", "x-device-token", "x-user-token"],
)


@app.exception_handler(HTTPException)
async def http_error_handler(_: Request, exc: HTTPException) -> JSONResponse:
    if exc.status_code in {401, 403}:
        logger.warning("Solicitud rechazada: status=%s", exc.status_code)
    if isinstance(exc.detail, dict) and {"code", "message"}.issubset(exc.detail):
        payload = exc.detail
    else:
        payload = {"code": "HTTP_ERROR", "message": "No se pudo completar la solicitud."}
    return JSONResponse(status_code=exc.status_code, content=payload, headers=exc.headers)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    fields = [".".join(str(part) for part in error["loc"] if part not in {"body", "query", "path", "header"}) for error in exc.errors()]
    return JSONResponse(
        status_code=422,
        content={"code": "VALIDATION_ERROR", "message": "Los datos enviados no son válidos.", "fields": fields},
    )


@app.exception_handler(Exception)
async def unexpected_error_handler(_: Request, exc: Exception) -> JSONResponse:
    logger.exception("Error interno no controlado: %s", type(exc).__name__)
    return JSONResponse(status_code=500, content={"code": "INTERNAL_ERROR", "message": "Ocurrió un error interno."})


app.include_router(health.router)
app.include_router(auth.router)
app.include_router(devices.router)
app.include_router(readings.router)
app.include_router(tanks.router)
app.include_router(alerts.router)
