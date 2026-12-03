"""Crea de forma idempotente el tanque y dispositivo de demostración."""

from sqlalchemy import select

from app.db import SessionLocal, ensure_schema
from app.models import Device, Tank


def seed() -> None:
    ensure_schema()  # tablas (incluidas alertas y llegadas) y columnas nuevas, de forma idempotente
    with SessionLocal() as db:
        tank = db.get(Tank, "tank-1")
        if tank is None:
            tank = Tank(id="tank-1", name="Cisterna casa", capacity_liters=1000,
                        usable_height_cm=120, low_threshold_percent=20)
            db.add(tank)
        else:
            tank.name = "Cisterna casa"
            tank.capacity_liters = 1000
            tank.usable_height_cm = 120
            tank.low_threshold_percent = 20

        device = db.get(Device, "AQS-000123")
        if device is not None and device.tank_id != "tank-1":
            raise ValueError("AQS-000123 ya está vinculado a otro tanque.")
        other_device = db.scalar(select(Device).where(Device.tank_id == "tank-1"))
        if other_device is not None and other_device.device_id != "AQS-000123":
            raise ValueError("tank-1 ya está vinculado a otro dispositivo.")
        if device is None:
            db.add(Device(device_id="AQS-000123", tank_id="tank-1"))
        db.commit()


if __name__ == "__main__":
    seed()
    print("Semilla AquaSense aplicada.")
