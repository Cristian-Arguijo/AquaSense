from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Index, Integer, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class User(Base):
    """Persona que usa la app. El token de sesión permite consultar y vincular SUS tanques sin llevar llaves de administrador."""

    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    email: Mapped[str] = mapped_column(String(200), nullable=False, unique=True)
    auth_method: Mapped[str] = mapped_column(String(20), nullable=False)
    token: Mapped[str] = mapped_column(String(64), nullable=False, unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    tanks: Mapped[list[Tank]] = relationship(back_populates="owner")


class Tank(Base):
    __tablename__ = "tanks"

    id: Mapped[str] = mapped_column(String(100), primary_key=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    capacity_liters: Mapped[int] = mapped_column(Integer, nullable=False)
    usable_height_cm: Mapped[float] = mapped_column(Float, nullable=False)
    low_threshold_percent: Mapped[float] = mapped_column(Float, nullable=False)
    # Dueño del tanque. NULL = tanque creado con la llave de administrador (curl, seed.py, pruebas).
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    owner: Mapped[User | None] = relationship(back_populates="tanks")
    device: Mapped[Device | None] = relationship(back_populates="tank", uselist=False, cascade="all, delete-orphan")


class Device(Base):
    __tablename__ = "devices"
    __table_args__ = (UniqueConstraint("tank_id", name="uq_devices_tank_id"),)

    device_id: Mapped[str] = mapped_column(String(100), primary_key=True)
    tank_id: Mapped[str] = mapped_column(ForeignKey("tanks.id", ondelete="CASCADE"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    tank: Mapped[Tank] = relationship(back_populates="device")
    readings: Mapped[list[Reading]] = relationship(back_populates="device", cascade="all, delete-orphan")


class Reading(Base):
    __tablename__ = "readings"
    __table_args__ = (Index("ix_readings_device_created", "device_id", "created_at"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    device_id: Mapped[str] = mapped_column(ForeignKey("devices.device_id", ondelete="CASCADE"), nullable=False)
    distance_cm: Mapped[float] = mapped_column(Float, nullable=False)
    level_cm: Mapped[float] = mapped_column(Float, nullable=False)
    percent: Mapped[float] = mapped_column(Float, nullable=False)
    liters: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    device: Mapped[Device] = relationship(back_populates="readings")


class Alert(Base):
    """Evento visible para el usuario (llegada del agua, nivel bajo, tanque lleno). Se crea al procesar la lectura."""

    __tablename__ = "alerts"
    __table_args__ = (Index("ix_alerts_tank_created", "tank_id", "created_at"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tank_id: Mapped[str] = mapped_column(ForeignKey("tanks.id", ondelete="CASCADE"), nullable=False)
    type: Mapped[str] = mapped_column(String(20), nullable=False)  # llegada | nivel_bajo | tanque_lleno
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    level_percent: Mapped[float] = mapped_column(Float, nullable=False)
    liters: Mapped[int] = mapped_column(Integer, nullable=False)
    message: Mapped[str] = mapped_column(String(300), nullable=False)
    read: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)


class ServiceArrival(Base):
    """Llegada del servicio de agua: abierta mientras el nivel sigue subiendo (ended_at nulo)."""

    __tablename__ = "service_arrivals"
    __table_args__ = (Index("ix_arrivals_tank_started", "tank_id", "started_at"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tank_id: Mapped[str] = mapped_column(ForeignKey("tanks.id", ondelete="CASCADE"), nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    start_liters: Mapped[int] = mapped_column(Integer, nullable=False)
    end_liters: Mapped[int | None] = mapped_column(Integer, nullable=True)
    liters_gained: Mapped[int | None] = mapped_column(Integer, nullable=True)


class TankDetectionState(Base):
    """Estado del detector por tanque (banderas de armado, llegada abierta y últimos niveles suavizados)."""

    __tablename__ = "tank_detection_states"

    tank_id: Mapped[str] = mapped_column(ForeignKey("tanks.id", ondelete="CASCADE"), primary_key=True)
    low_armed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    full_armed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    open_arrival_id: Mapped[int | None] = mapped_column(ForeignKey("service_arrivals.id", ondelete="SET NULL"), nullable=True)
    peak_percent: Mapped[float | None] = mapped_column(Float, nullable=True)
    peak_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    no_rise_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    service_state: Mapped[str] = mapped_column(String(20), nullable=False, default="sin_agua")
    recent_levels: Mapped[str] = mapped_column(String(200), nullable=False, default="")  # porcentajes separados por coma
