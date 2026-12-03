from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class HealthResponse(BaseModel):
    status: str
    database: str


class ErrorResponse(BaseModel):
    code: str
    message: str


class ReadingCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    device_id: str = Field(alias="deviceId", min_length=1, max_length=100)
    distance_cm: float = Field(alias="distanceCm", ge=0, le=1000, allow_inf_nan=False)


class ReadingAccepted(BaseModel):
    reading_id: int = Field(alias="readingId")
    device_id: str = Field(alias="deviceId")
    distance_cm: float = Field(alias="distanceCm")
    level_cm: float = Field(alias="levelCm")
    percent: float
    liters: int
    created_at: datetime = Field(alias="createdAt")
    message: str


class DeviceLinkCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    device_id: str = Field(alias="deviceId", min_length=1, max_length=100)
    tank_id: str = Field(alias="tankId", min_length=1, max_length=100)
    name: str = Field(min_length=1, max_length=160)
    capacity_liters: int = Field(alias="capacityLiters", gt=0)
    usable_height_cm: float = Field(alias="usableHeightCm", gt=0, allow_inf_nan=False)
    low_threshold_percent: float = Field(alias="lowThresholdPercent", ge=0, le=100, allow_inf_nan=False)


class DeviceLinkResponse(BaseModel):
    device_id: str = Field(alias="deviceId")
    tank_id: str = Field(alias="tankId")
    message: str


class TankLevelResponse(BaseModel):
    tank_id: str = Field(alias="tankId")
    percent: float
    liters: int
    distance_cm: float | None = Field(alias="distanceCm")
    service_state: str = Field(alias="serviceState")
    last_reading_at: datetime | None = Field(alias="lastReadingAt")
    sensor_online: bool = Field(alias="sensorOnline")
    unread_alerts_count: int = Field(default=0, alias="unreadAlertsCount")


class TankReadingResponse(BaseModel):
    reading_id: int = Field(alias="readingId")
    device_id: str = Field(alias="deviceId")
    distance_cm: float = Field(alias="distanceCm")
    level_cm: float = Field(alias="levelCm")
    percent: float
    liters: int
    created_at: datetime = Field(alias="createdAt")


class DemoSessionCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=160)
    email: str = Field(min_length=3, max_length=200, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    auth_method: Literal["google", "email", "guest"] = Field(alias="authMethod")


class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    auth_method: str = Field(alias="authMethod")


class TankSummary(BaseModel):
    tank_id: str = Field(alias="tankId")
    name: str
    capacity_liters: int = Field(alias="capacityLiters")
    usable_height_cm: float = Field(alias="usableHeightCm")
    low_threshold_percent: float = Field(alias="lowThresholdPercent")
    device_id: str | None = Field(alias="deviceId")


class DemoSessionResponse(BaseModel):
    user: UserResponse
    token: str
    tanks: list[TankSummary]


class AlertResponse(BaseModel):
    alert_id: int = Field(alias="alertId")
    tank_id: str = Field(alias="tankId")
    type: Literal["llegada", "nivel_bajo", "tanque_lleno"]
    created_at: datetime = Field(alias="createdAt")
    level_percent: float = Field(alias="levelPercent")
    liters: int
    message: str
    read: bool


class AlertsReadAllResponse(BaseModel):
    updated: int


class ArrivalResponse(BaseModel):
    arrival_id: int = Field(alias="arrivalId")
    tank_id: str = Field(alias="tankId")
    started_at: datetime = Field(alias="startedAt")
    ended_at: datetime | None = Field(alias="endedAt")
    start_liters: int = Field(alias="startLiters")
    end_liters: int | None = Field(alias="endLiters")
    liters_gained: int | None = Field(alias="litersGained")
    open: bool


class TankPatch(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str | None = Field(default=None, min_length=1, max_length=160)
    low_threshold_percent: float | None = Field(default=None, alias="lowThresholdPercent", ge=5, le=90, allow_inf_nan=False)
