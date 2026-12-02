#pragma once

#include <stdint.h>

// Red abierta simulada por Wokwi.
static constexpr char WIFI_SSID[] = "Wokwi-GUEST";
static constexpr char WIFI_PASSWORD[] = "";
static constexpr uint8_t WIFI_CHANNEL = 6;

// URL pública del quick tunnel, sin slash final. Cambia este valor al reiniciar cloudflared.
static constexpr char BACKEND_BASE_URL[] = "https://xxxx.trycloudflare.com";

// Debe coincidir con el deviceId del onboarding y DEVICE_TOKENS en backend/.env.
static constexpr char DEVICE_ID[] = "AQS-000123";
static constexpr char DEVICE_TOKEN[] = "token-de-prueba";

static constexpr uint32_t SEND_INTERVAL_MS = 5000UL;
static constexpr float TANK_USABLE_HEIGHT_CM = 120.0F;
