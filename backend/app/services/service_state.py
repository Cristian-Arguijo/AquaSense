"""Estimación demostrativa del estado del servicio de agua."""

from collections.abc import Sequence
from typing import Protocol


class LevelSample(Protocol):
    percent: float
    level_cm: float


def determine_service_state(readings: Sequence[LevelSample]) -> str:
    """Clasifica usando lecturas en orden cronológico (antigua a reciente).

    En la siguiente versión este estado se reemplazará por detección real.
    """
    if not readings:
        return "sin_agua"
    latest = readings[-1]
    if latest.percent >= 95:
        return "tanque_lleno"
    if len(readings) >= 3:
        last_three = readings[-3:]
        if all(a.level_cm < b.level_cm for a, b in zip(last_three, last_three[1:])):
            return "agua_llegando"
        if all(a.percent < b.percent for a, b in zip(last_three, last_three[1:])):
            return "agua_llegando"
    return "sin_agua"
