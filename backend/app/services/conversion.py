"""Conversión y suavizado de las mediciones crudas del sensor."""

from collections.abc import Iterable
from dataclasses import dataclass
import math


@dataclass(frozen=True)
class LevelCalculation:
    level_cm: float
    percent: float
    liters: int


def moving_average_distance(
    previous_distances_cm: Iterable[float],
    incoming_distance_cm: float,
    window_size: int = 3,
) -> float:
    """Promedia la lectura actual con hasta las window_size-1 anteriores."""
    if window_size < 1:
        raise ValueError("window_size debe ser al menos 1")
    if not math.isfinite(incoming_distance_cm):
        raise ValueError("La distancia debe ser finita")

    previous = list(previous_distances_cm)
    previous_window = previous[-(window_size - 1):] if window_size > 1 else []
    samples = [*previous_window, incoming_distance_cm]
    if any(not math.isfinite(value) for value in samples):
        raise ValueError("Las distancias deben ser finitas")
    return sum(samples) / len(samples)


def convert_distance(
    distance_cm: float,
    usable_height_cm: float,
    capacity_liters: int,
) -> LevelCalculation:
    """Convierte distancia en nivel, porcentaje y litros, limitando extremos."""
    if not math.isfinite(distance_cm) or distance_cm < 0:
        raise ValueError("La distancia debe ser finita y no negativa")
    if not math.isfinite(usable_height_cm) or usable_height_cm <= 0:
        raise ValueError("La altura útil debe ser finita y mayor que cero")
    if capacity_liters <= 0:
        raise ValueError("La capacidad debe ser mayor que cero")

    level_cm = max(0.0, min(usable_height_cm, usable_height_cm - distance_cm))
    percent = round((level_cm / usable_height_cm) * 100.0, 1)
    liters = int((percent / 100.0 * capacity_liters) + 0.5)
    return LevelCalculation(level_cm=round(level_cm, 1), percent=percent, liters=liters)
