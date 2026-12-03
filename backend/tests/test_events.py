"""Detector de eventos (función pura): no necesita base de datos ni servidor."""

from datetime import datetime, timedelta, timezone

from app.services.events import DetectionParams, DetectionState, alert_message, evaluate

T0 = datetime(2026, 12, 3, 12, 0, tzinfo=timezone.utc)


def run(levels: list[float], low: float = 20, state: DetectionState | None = None, params: DetectionParams | None = None):
    """Procesa los niveles en orden y devuelve [(posición, tipo)] más el estado final."""
    state = state or DetectionState()
    seen: list[tuple[int, str]] = []
    for index, level in enumerate(levels):
        result = evaluate(state, level, T0 + timedelta(seconds=10 * index), low, params)
        seen += [(index, event.kind) for event in result.events]
        state = result.state
    return seen, state


def kinds(seen: list[tuple[int, str]]) -> list[str]:
    return [kind for _, kind in seen]


def test_gradual_sustained_rise_is_an_arrival() -> None:
    seen, state = run([40, 40, 41.5, 43.5])
    assert seen == [(3, "llegada")]
    assert state.arrival_open and state.service_state == "agua_llegando"


def test_a_rise_of_less_than_three_points_is_not_an_arrival() -> None:
    assert run([40, 40.8, 41.6, 42.4])[0] == []


def test_single_big_jump_is_an_arrival_even_when_the_trend_is_broken_or_there_are_few_readings() -> None:
    # una bajada previa de 1 punto rompe la "subida sostenida", pero el salto de 11 puntos sí cuenta
    assert run([30, 29, 40])[0] == [(2, "llegada")]
    assert run([30, 41])[0] == [(1, "llegada")]  # aún no hay 3 lecturas
    assert run([30, 29, 38.9])[0] == []  # 9.9 puntos: ni salto (10) ni subida sostenida


def test_small_noise_without_trend_creates_nothing() -> None:
    noise = [50, 50.3, 49.9, 50.4, 50.0, 50.3, 49.8, 50.2, 50.1, 49.9]
    seen, state = run(noise)
    assert seen == [] and state.service_state == "sin_agua"


def test_a_dip_bigger_than_the_noise_tolerance_breaks_the_sustained_rise() -> None:
    assert run([40, 44, 43, 46])[0] == []  # 44 → 43 baja 1 punto (> 0.5): no es una subida sostenida


def test_only_one_arrival_alert_while_the_arrival_is_open() -> None:
    seen, state = run([30, 30, 41, 55, 70, 78])
    assert kinds(seen) == ["llegada"] and state.arrival_open


def test_arrival_closes_after_three_readings_without_rising_and_remembers_the_peak() -> None:
    levels = [30, 30, 41, 55, 60, 60, 59.8, 59.9]
    seen, state = run(levels)
    assert kinds(seen) == ["llegada", "llegada_fin"] and seen[1][0] == 7  # cierra con la 3.ª lectura sin subir
    closing = [event for event in _events(levels) if event.kind == "llegada_fin"][0]
    assert closing.end_percent == 60 and closing.ended_at == T0 + timedelta(seconds=40)  # momento en que dejó de subir
    assert not state.arrival_open and state.service_state == "sin_agua"


def _events(levels: list[float]):
    state, out = DetectionState(), []
    for index, level in enumerate(levels):
        result = evaluate(state, level, T0 + timedelta(seconds=10 * index), 20)
        out += result.events
        state = result.state
    return out


def test_low_level_fires_on_the_downward_crossing_and_not_twice_in_a_row() -> None:
    seen, _ = run([30, 25, 19, 18, 17])
    assert seen == [(2, "nivel_bajo")]


def test_low_level_hysteresis_needs_the_rearm_margin() -> None:
    # 22 y 24 están sobre el umbral (20) pero no superan 20 + 5: sigue desarmado. 26 sí rearma.
    seen, _ = run([30, 25, 19, 22, 19, 24, 19, 26, 19])
    assert seen == [(2, "nivel_bajo"), (8, "nivel_bajo")]


def test_first_reading_below_the_threshold_alerts_once() -> None:
    seen, _ = run([12, 11, 10])
    assert seen == [(0, "nivel_bajo")]


def test_threshold_comes_from_the_tank() -> None:
    assert kinds(run([60, 55, 49], low=50)[0]) == ["nivel_bajo"]
    assert run([60, 55, 49], low=20)[0] == []


def test_full_tank_fires_when_crossing_95_and_closes_the_arrival() -> None:
    seen, state = run([80, 85, 91, 96])
    assert kinds(seen) == ["llegada", "tanque_lleno", "llegada_fin"]
    assert not state.arrival_open and state.service_state == "tanque_lleno"


def test_no_second_arrival_right_after_the_tank_fills_up() -> None:
    # Regresión: la subida 89.7 → 95.3 → 98 cerraba la llegada y la lectura siguiente abría otra falsa.
    seen, _ = run([36, 45, 54, 63, 72, 81, 89.7, 95.3, 98, 98, 98])
    assert kinds(seen).count("llegada") == 1 and kinds(seen).count("tanque_lleno") == 1


def test_a_new_arrival_needs_a_fresh_rise_after_the_previous_one_closed() -> None:
    seen, _ = run([30, 30, 41, 55, 60, 60, 59.9, 59.9, 59.9, 60, 60.5, 61, 66])
    assert kinds(seen) == ["llegada", "llegada_fin", "llegada"]  # la segunda, por la subida nueva 61 → 66 (≥ 3 puntos en 3 lecturas)


def test_full_hysteresis_rearms_only_below_90() -> None:
    seen, _ = run([80, 85, 91, 96, 97, 96, 92, 96, 88, 90, 96])
    assert kinds(seen).count("tanque_lleno") == 2  # la primera subida y la que sigue al rearme (88 < 90)


def test_starting_full_does_not_alert() -> None:
    seen, state = run([98, 98, 98])
    assert seen == [] and state.service_state == "tanque_lleno"


def test_parameters_can_be_tuned() -> None:
    relaxed = DetectionParams(arrival_jump_pct=5)
    assert kinds(run([30, 30, 36], params=relaxed)[0]) == ["llegada"]


def test_params_from_settings_keep_defaults_for_missing_values() -> None:
    from types import SimpleNamespace

    params = DetectionParams.from_settings(SimpleNamespace(arrival_jump_pct=7.5))
    assert params.arrival_jump_pct == 7.5 and params.full_threshold_pct == 95.0


def test_messages_are_in_spanish_and_do_not_promise_supply() -> None:
    assert alert_message("llegada", 52.4, 524) == "¡Llegó el agua! Tu tanque va en 52 %."
    assert alert_message("nivel_bajo", 18.2, 1182) == "Nivel bajo: quedan 1,182 L (18 %)."
    assert alert_message("tanque_lleno", 96.0, 960) == "Tu tanque está lleno (96 %)."
