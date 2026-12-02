from types import SimpleNamespace

from app.services.service_state import determine_service_state


def sample(level: float, percent: float | None = None) -> SimpleNamespace:
    return SimpleNamespace(level_cm=level, percent=percent if percent is not None else level)


def test_tank_full_takes_precedence() -> None:
    assert determine_service_state([sample(90, 95)]) == "tanque_lleno"


def test_three_consecutive_increases_mean_water_is_arriving() -> None:
    assert determine_service_state([sample(10), sample(11), sample(12)]) == "agua_llegando"


def test_other_patterns_mean_no_water() -> None:
    assert determine_service_state([sample(10), sample(11)]) == "sin_agua"
    assert determine_service_state([sample(10), sample(9), sample(8)]) == "sin_agua"
