from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuración cargada desde el entorno o desde backend/.env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "Copanbyte AquaSense API"
    database_url: str = "sqlite:///./aquasense.db"
    admin_key: str = ""
    app_api_key: str = ""
    device_tokens: str = ""
    sensor_online_minutes: int = Field(default=2, gt=0)
    max_request_body_bytes: int = Field(default=16_384, gt=0)
    cors_origins: str = "http://localhost:8081,http://localhost:19006"

    # Detección de eventos (ver app/services/events.py). Todos se pueden ajustar por variable de entorno.
    arrival_min_rise_pct: float = Field(default=3.0, gt=0)   # subida acumulada mínima para la llegada gradual
    arrival_window: int = Field(default=3, ge=2)             # lecturas que se miran para la subida sostenida
    noise_tolerance_pct: float = Field(default=0.5, ge=0)    # bajada permitida entre lecturas (ruido)
    arrival_jump_pct: float = Field(default=10.0, gt=0)      # salto único que cuenta como llegada (demostración)
    arrival_end_readings: int = Field(default=3, ge=1)       # lecturas sin subir para cerrar la llegada
    low_rearm_margin_pct: float = Field(default=5.0, ge=0)   # histéresis del nivel bajo
    full_threshold_pct: float = Field(default=95.0, gt=0, le=100)
    full_rearm_pct: float = Field(default=90.0, gt=0, le=100)

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def device_token_map(self) -> dict[str, str]:
        """Interpreta DEVICE_TOKENS como pares separados por coma y dos puntos."""
        tokens: dict[str, str] = {}
        for entry in self.device_tokens.split(","):
            device_id, separator, token = entry.strip().partition(":")
            if separator and device_id.strip() and token.strip():
                tokens[device_id.strip()] = token.strip()
        return tokens


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
