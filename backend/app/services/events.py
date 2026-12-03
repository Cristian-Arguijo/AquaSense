"""Detector de eventos del tanque: llegada del agua, nivel bajo y tanque lleno.

Es una función PURA (sin base de datos): recibe el estado anterior y el nivel suavizado de la lectura nueva y devuelve el
estado nuevo más los eventos que ocurrieron. `routers/readings.py` lo llama en la misma petición que guarda la lectura y
persiste el resultado, así la alerta existe apenas llega el dato (muy por debajo del máximo de 5 minutos).
"""

from __future__ import annotations

from dataclasses import dataclass, field, replace
from datetime import datetime
from typing import Literal

EventKind = Literal["llegada", "llegada_fin", "nivel_bajo", "tanque_lleno"]
ServiceState = Literal["sin_agua", "agua_llegando", "tanque_lleno"]


@dataclass(frozen=True)
class DetectionParams:
    arrival_min_rise_pct: float = 3.0
    arrival_window: int = 3
    noise_tolerance_pct: float = 0.5
    arrival_jump_pct: float = 10.0
    arrival_end_readings: int = 3
    low_rearm_margin_pct: float = 5.0
    full_threshold_pct: float = 95.0
    full_rearm_pct: float = 90.0

    @classmethod
    def from_settings(cls, source: object) -> DetectionParams:
        """Lee los umbrales de la configuración; lo que falte conserva su valor por defecto."""
        defaults = cls()
        return cls(**{name: getattr(source, name, getattr(defaults, name)) for name in cls.__dataclass_fields__})


@dataclass(frozen=True)
class DetectionState:
    low_armed: bool = True
    full_armed: bool = True
    arrival_open: bool = False
    peak_percent: float | None = None
    peak_at: datetime | None = None
    no_rise_count: int = 0
    service_state: ServiceState = "sin_agua"
    recent: tuple[float, ...] = ()  # últimos niveles suavizados, del más antiguo al más reciente


@dataclass(frozen=True)
class Event:
    kind: EventKind
    percent: float
    at: datetime
    start_percent: float | None = None  # llegada: nivel en que empezó a subir
    end_percent: float | None = None  # llegada_fin: nivel máximo alcanzado
    ended_at: datetime | None = None  # llegada_fin: cuándo dejó de subir


@dataclass
class Result:
    state: DetectionState
    events: list[Event] = field(default_factory=list)


def _arrival_start(recent: tuple[float, ...], percent: float, params: DetectionParams) -> float | None:
    """Devuelve el nivel donde empezó la subida si hay llegada (salto único o subida sostenida); si no, None."""
    previous = recent[-1] if recent else None
    if previous is not None and percent - previous >= params.arrival_jump_pct:
        return previous
    window = [*recent[-(params.arrival_window - 1):], percent]
    if len(window) < params.arrival_window:
        return None
    steps = [b - a for a, b in zip(window, window[1:])]
    if window[-1] - window[0] >= params.arrival_min_rise_pct and all(step >= -params.noise_tolerance_pct for step in steps):
        return window[0]
    return None


def evaluate(
    state: DetectionState,
    percent: float,
    at: datetime,
    low_threshold_pct: float,
    params: DetectionParams | None = None,
) -> Result:
    """Procesa UNA lectura (nivel suavizado en %) y devuelve el estado nuevo y los eventos generados."""
    params = params or DetectionParams()
    events: list[Event] = []
    previous = state.recent[-1] if state.recent else None
    low_armed, full_armed = state.low_armed, state.full_armed
    arrival_open, peak, peak_at, no_rise = state.arrival_open, state.peak_percent, state.peak_at, state.no_rise_count

    # --- Llegada del agua ---
    if not arrival_open:
        start = _arrival_start(state.recent, percent, params)
        if start is not None:
            events.append(Event("llegada", percent, at, start_percent=start))
            arrival_open, peak, peak_at, no_rise = True, percent, at, 0
    else:
        if peak is None or percent > peak:
            peak, peak_at = percent, at
        rising = previous is None or percent - previous > params.noise_tolerance_pct
        no_rise = 0 if rising else no_rise + 1

    # --- Tanque lleno (cruce hacia arriba) ---
    if full_armed and percent >= params.full_threshold_pct:
        full_armed = False
        if previous is not None and previous < params.full_threshold_pct:
            events.append(Event("tanque_lleno", percent, at))
    elif not full_armed and percent < params.full_rearm_pct:
        full_armed = True

    # --- Cierre de la llegada: dejó de subir o el tanque se llenó ---
    arrival_closed = False
    if arrival_open and (no_rise >= params.arrival_end_readings or percent >= params.full_threshold_pct):
        events.append(Event("llegada_fin", percent, at, end_percent=peak, ended_at=peak_at or at))
        arrival_open, peak, peak_at, no_rise, arrival_closed = False, None, None, 0, True

    # --- Nivel bajo (cruce hacia abajo; la primera lectura ya baja también cuenta) ---
    if low_armed and percent < low_threshold_pct and (previous is None or previous >= low_threshold_pct):
        low_armed = False
        events.append(Event("nivel_bajo", percent, at))
    elif not low_armed and percent > low_threshold_pct + params.low_rearm_margin_pct:
        low_armed = True
    elif low_armed and percent < low_threshold_pct:
        low_armed = False  # ya estaba bajo al empezar a vigilar: no se repite la alerta

    # --- Estado del servicio (con histéresis en "lleno") ---
    if arrival_open:
        service: ServiceState = "agua_llegando"
    elif percent >= params.full_threshold_pct or (state.service_state == "tanque_lleno" and percent >= params.full_rearm_pct):
        service = "tanque_lleno"
    else:
        service = "sin_agua"

    # Al cerrarse una llegada la ventana empieza de cero: las lecturas de la subida que acaba de terminar no deben abrir
    # otra llegada (p. ej. 91 → 96 → 98 % al llenarse el tanque).
    recent = (percent,) if arrival_closed else (*state.recent, percent)[-max(params.arrival_window, 3):]
    new_state = replace(
        state, low_armed=low_armed, full_armed=full_armed, arrival_open=arrival_open, peak_percent=peak,
        peak_at=peak_at, no_rise_count=no_rise, service_state=service, recent=recent,
    )
    return Result(new_state, events)


def alert_message(kind: str, percent: float, liters: int) -> str:
    """Textos en español, iguales para todos los clientes. No prometen suministro."""
    shown = f"{percent:.0f}"
    if kind == "llegada":
        return f"¡Llegó el agua! Tu tanque va en {shown} %."
    if kind == "nivel_bajo":
        return f"Nivel bajo: quedan {liters:,} L ({shown} %)."
    if kind == "tanque_lleno":
        return f"Tu tanque está lleno ({shown} %)."
    raise ValueError(f"Tipo de alerta desconocido: {kind}")
