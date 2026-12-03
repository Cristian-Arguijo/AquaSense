from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Alert, ServiceArrival, Tank
from app.schemas import AlertResponse, AlertsReadAllResponse, ArrivalResponse
from app.security import Principal, ensure_tank_access, read_principal, write_principal
from app.services.alerts import as_utc

router = APIRouter(prefix="/api/tanks", tags=["alerts"])


def _tank_or_404(db: Session, tank_id: str, principal: Principal) -> Tank:
    tank = db.get(Tank, tank_id)
    if tank is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "TANK_NOT_FOUND", "message": "No se encontró el tanque solicitado."},
        )
    ensure_tank_access(principal, tank)
    return tank


def _alert_out(alert: Alert) -> AlertResponse:
    return AlertResponse(
        alertId=alert.id, tankId=alert.tank_id, type=alert.type, createdAt=as_utc(alert.created_at),  # type: ignore[arg-type]
        levelPercent=alert.level_percent, liters=alert.liters, message=alert.message, read=alert.read,
    )


@router.get("/{tank_id}/alerts", response_model=list[AlertResponse])
def list_alerts(
    tank_id: str,
    db: Annotated[Session, Depends(get_db)],
    principal: Annotated[Principal, Depends(read_principal)],
    since: datetime | None = None,
    unread: bool = False,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> list[AlertResponse]:
    """Alertas del tanque, las más recientes primero. `since` es inclusivo: el cliente descarta las que ya conoce por id."""
    _tank_or_404(db, tank_id, principal)
    query = select(Alert).where(Alert.tank_id == tank_id)
    if since is not None:
        query = query.where(Alert.created_at >= as_utc(since))
    if unread:
        query = query.where(Alert.read.is_(False))
    return [_alert_out(item) for item in db.scalars(query.order_by(Alert.created_at.desc(), Alert.id.desc()).limit(limit))]


@router.post("/{tank_id}/alerts/read-all", response_model=AlertsReadAllResponse)
def mark_all_read(
    tank_id: str,
    db: Annotated[Session, Depends(get_db)],
    principal: Annotated[Principal, Depends(write_principal)],
) -> AlertsReadAllResponse:
    _tank_or_404(db, tank_id, principal)
    result = db.execute(update(Alert).where(Alert.tank_id == tank_id, Alert.read.is_(False)).values(read=True))
    db.commit()
    return AlertsReadAllResponse(updated=result.rowcount or 0)


@router.post("/{tank_id}/alerts/{alert_id}/read", response_model=AlertResponse)
def mark_read(
    tank_id: str,
    alert_id: int,
    db: Annotated[Session, Depends(get_db)],
    principal: Annotated[Principal, Depends(write_principal)],
) -> AlertResponse:
    _tank_or_404(db, tank_id, principal)
    alert = db.get(Alert, alert_id)
    if alert is None or alert.tank_id != tank_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ALERT_NOT_FOUND", "message": "No se encontró la alerta solicitada."},
        )
    alert.read = True
    db.commit()
    return _alert_out(alert)


@router.get("/{tank_id}/arrivals", response_model=list[ArrivalResponse])
def list_arrivals(
    tank_id: str,
    db: Annotated[Session, Depends(get_db)],
    principal: Annotated[Principal, Depends(read_principal)],
    from_: Annotated[datetime | None, Query(alias="from")] = None,
    to: datetime | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> list[ArrivalResponse]:
    """Historial de llegadas del servicio (la abierta, si la hay, va primero porque es la más reciente)."""
    _tank_or_404(db, tank_id, principal)
    query = select(ServiceArrival).where(ServiceArrival.tank_id == tank_id)
    if from_ is not None:
        query = query.where(ServiceArrival.started_at >= as_utc(from_))
    if to is not None:
        query = query.where(ServiceArrival.started_at <= as_utc(to))
    return [
        ArrivalResponse(
            arrivalId=item.id, tankId=item.tank_id, startedAt=as_utc(item.started_at),  # type: ignore[arg-type]
            endedAt=as_utc(item.ended_at), startLiters=item.start_liters, endLiters=item.end_liters,
            litersGained=item.liters_gained, open=item.ended_at is None,
        )
        for item in db.scalars(query.order_by(ServiceArrival.started_at.desc(), ServiceArrival.id.desc()).limit(limit))
    ]
