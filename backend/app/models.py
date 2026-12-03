from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, Float, ForeignKey, Index, Integer, String, UniqueConstraint, func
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
