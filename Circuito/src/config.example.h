#pragma once

#include <stdint.h>

// Red abierta simulada por Wokwi.
static constexpr char WIFI_SSID[] = "Wokwi-GUEST";
static constexpr char WIFI_PASSWORD[] = "";
static constexpr uint8_t WIFI_CHANNEL = 6;

// Backend en TU laptop, visto desde Wokwi (extensión de VS Code): host.wokwi.internal. Sin túnel ni HTTPS.
// El backend debe estar encendido con --host 0.0.0.0 --port 8000. Sin slash final.
// (Los túneles públicos cloudflared/Pinggy no funcionaron con Wokwi; ver Circuito/README.md.)
static constexpr char BACKEND_BASE_URL[] = "http://host.wokwi.internal:8000";

// Debe coincidir con el deviceId del onboarding y DEVICE_TOKENS en backend/.env.
static constexpr char DEVICE_ID[] = "AQS-000123";
static constexpr char DEVICE_TOKEN[] = "token-de-prueba";

static constexpr uint32_t SEND_INTERVAL_MS = 5000UL;
static constexpr float TANK_USABLE_HEIGHT_CM = 120.0F;
