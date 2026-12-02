import pytest

from app.services.conversion import convert_distance, moving_average_distance


def test_converts_distance_to_level_percent_and_liters() -> None:
    result = convert_distance(distance_cm=45.6, usable_height_cm=120, capacity_liters=1000)

    assert result.level_cm == 74.4
    assert result.percent == 62.0
    assert result.liters == 620


@pytest.mark.parametrize(
    ("distance_cm", "expected_level_cm", "expected_percent", "expected_liters"),
    [(120, 0, 0, 0), (180, 0, 0, 0), (0, 120, 100, 1000)],
)
def test_clamps_distance_extremes(
    distance_cm: float,
    expected_level_cm: float,
    expected_percent: float,
    expected_liters: int,
) -> None:
    result = convert_distance(distance_cm, usable_height_cm=120, capacity_liters=1000)

    assert (result.level_cm, result.percent, result.liters) == (
        expected_level_cm,
        expected_percent,
        expected_liters,
    )


def test_moving_average_uses_only_the_last_three_samples() -> None:
    result = moving_average_distance([20, 40, 50], incoming_distance_cm=60)

    assert result == 50


@pytest.mark.parametrize(
    ("distance_cm", "height_cm", "capacity_liters"),
    [(-1, 120, 1000), (10, 0, 1000), (10, 120, 0)],
)
def test_rejects_invalid_conversion_inputs(
    distance_cm: float,
    height_cm: float,
    capacity_liters: int,
) -> None:
    with pytest.raises(ValueError):
        convert_distance(distance_cm, height_cm, capacity_liters)
