#include <Arduino.h>
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WiFi.h>
#include <WiFiClient.h>
#include <WiFiClientSecure.h>

#include <algorithm>

#include "config.h"

namespace {

// Pines existentes en diagram.json; los LEDs son activos en alto.
constexpr uint8_t PIN_TRIG = 26;
constexpr uint8_t PIN_ECHO = 25;
constexpr uint8_t PIN_LED_LOW = 18;
constexpr uint8_t PIN_LED_MID = 19;
constexpr uint8_t PIN_LED_HIGH = 21;
constexpr uint8_t PIN_LED_STATUS = 27;

constexpr float MIN_DISTANCE_CM = 2.0F;
constexpr float MAX_DISTANCE_CM = 400.0F;
constexpr float LOW_LEVEL_PERCENT = 20.0F;
constexpr float HIGH_LEVEL_PERCENT = 80.0F;
constexpr uint32_t ECHO_TIMEOUT_US = 30000UL;
constexpr uint8_t SAMPLE_COUNT = 5;
constexpr uint32_t SAMPLE_GAP_MS = 50UL;
constexpr uint32_t WIFI_RETRY_INTERVAL_MS = 10000UL;
constexpr uint32_t HTTP_TIMEOUT_MS = 10000UL;  // el apretón de manos HTTPS en Wokwi tarda más de 3 s
constexpr uint32_t STATUS_PULSE_MS = 180UL;
constexpr uint32_t ERROR_BLINK_INTERVAL_MS = 220UL;
constexpr uint8_t ERROR_BLINK_TOGGLES = 6;
constexpr uint8_t PENDING_QUEUE_CAPACITY = 10;

static_assert(SEND_INTERVAL_MS >= 5000UL && SEND_INTERVAL_MS <= 10000UL,
              "SEND_INTERVAL_MS debe estar entre 5000 y 10000 ms");
static_assert(TANK_USABLE_HEIGHT_CM > 0.0F, "La altura útil debe ser mayor que cero");

struct Reading {
  float distanceCm;
};

enum class PostResult : uint8_t {
  Success,
  TransientFailure,
  Unauthorized,
  NotFound,
  PermanentFailure,
};

Reading pendingReadings[PENDING_QUEUE_CAPACITY] = {};
uint8_t queueHead = 0;
uint8_t queueCount = 0;

bool authorizationRejected = false;
bool lastWifiConnected = false;
bool errorBlinkActive = false;
bool errorLedOn = false;
uint8_t errorTogglesRemaining = 0;

uint32_t lastMeasurementAt = 0;
uint32_t lastWifiRetryAt = 0;
uint32_t nextErrorToggleAt = 0;
uint32_t statusPulseUntil = 0;
bool firstMeasurement = true;

void setLevelLeds(bool low, bool mid, bool high) {
  digitalWrite(PIN_LED_LOW, low ? HIGH : LOW);
  digitalWrite(PIN_LED_MID, mid ? HIGH : LOW);
  digitalWrite(PIN_LED_HIGH, high ? HIGH : LOW);
}

float calculateLocalPercent(float distanceCm) {
  const float levelCm = TANK_USABLE_HEIGHT_CM - distanceCm;
  const float rawPercent = (levelCm / TANK_USABLE_HEIGHT_CM) * 100.0F;
  return std::max(0.0F, std::min(100.0F, rawPercent));
}

void updateLevelLeds(float localPercent) {
  errorBlinkActive = false;
  errorLedOn = false;
  if (localPercent < LOW_LEVEL_PERCENT) {
    setLevelLeds(true, false, false);
  } else if (localPercent < HIGH_LEVEL_PERCENT) {
    setLevelLeds(false, true, false);
  } else {
    setLevelLeds(false, false, true);
  }
}

void startErrorBlink() {
  errorBlinkActive = true;
  errorLedOn = false;
  errorTogglesRemaining = ERROR_BLINK_TOGGLES;
  nextErrorToggleAt = millis();
  setLevelLeds(false, false, false);
}

void serviceErrorBlink(uint32_t now) {
  if (!errorBlinkActive || static_cast<int32_t>(now - nextErrorToggleAt) < 0) {
    return;
  }

  errorLedOn = !errorLedOn;
  digitalWrite(PIN_LED_LOW, errorLedOn ? HIGH : LOW);
  --errorTogglesRemaining;
  nextErrorToggleAt = now + ERROR_BLINK_INTERVAL_MS;

  if (errorTogglesRemaining == 0) {
    errorBlinkActive = false;
    digitalWrite(PIN_LED_LOW, LOW);
  }
}

bool measureMedianDistance(float &medianDistanceCm) {
  float validSamples[SAMPLE_COUNT] = {};
  uint8_t validCount = 0;

  for (uint8_t sampleIndex = 0; sampleIndex < SAMPLE_COUNT; ++sampleIndex) {
    digitalWrite(PIN_TRIG, LOW);
    delayMicroseconds(2);
    digitalWrite(PIN_TRIG, HIGH);
    delayMicroseconds(10);
    digitalWrite(PIN_TRIG, LOW);

    const unsigned long durationUs = pulseIn(PIN_ECHO, HIGH, ECHO_TIMEOUT_US);
    if (durationUs > 0UL) {
      const float distanceCm = static_cast<float>(durationUs) * 0.0343F / 2.0F;
      if (distanceCm >= MIN_DISTANCE_CM && distanceCm <= MAX_DISTANCE_CM) {
        validSamples[validCount++] = distanceCm;
      } else {
        Serial.printf("[%s] muestra fuera de rango: %.1f cm\n", DEVICE_ID, distanceCm);
      }
    }

    if (sampleIndex + 1 < SAMPLE_COUNT) {
      delay(SAMPLE_GAP_MS);
    }
  }

  if (validCount == 0) {
    Serial.printf("[%s] sin eco: no hubo muestras válidas (rango %.0f-%.0f cm)\n",
                  DEVICE_ID, MIN_DISTANCE_CM, MAX_DISTANCE_CM);
    startErrorBlink();
    return false;
  }

  std::sort(validSamples, validSamples + validCount);
  if (validCount % 2 == 1) {
    medianDistanceCm = validSamples[validCount / 2];
  } else {
    medianDistanceCm = (validSamples[(validCount / 2) - 1] + validSamples[validCount / 2]) / 2.0F;
  }
  return true;
}

void enqueueReading(const Reading &reading) {
  uint8_t tailIndex;
  if (queueCount == PENDING_QUEUE_CAPACITY) {
    // La cola conserva las lecturas más recientes descartando la más antigua.
    queueHead = (queueHead + 1) % PENDING_QUEUE_CAPACITY;
    tailIndex = (queueHead + queueCount - 1) % PENDING_QUEUE_CAPACITY;
    Serial.printf("[%s] cola llena; se descarta la lectura más antigua\n", DEVICE_ID);
  } else {
    tailIndex = (queueHead + queueCount) % PENDING_QUEUE_CAPACITY;
    ++queueCount;
  }
  pendingReadings[tailIndex] = reading;
}

void discardOldestReading() {
  if (queueCount == 0) {
    return;
  }
  queueHead = (queueHead + 1) % PENDING_QUEUE_CAPACITY;
  --queueCount;
}

void clearPendingReadings() {
  queueHead = 0;
  queueCount = 0;
}

String buildReadingsUrl() {
  String baseUrl(BACKEND_BASE_URL);
  while (baseUrl.endsWith("/")) {
    baseUrl.remove(baseUrl.length() - 1);
  }
  return baseUrl + "/api/readings";
}

int postReading(const Reading &reading) {
  const String url = buildReadingsUrl();
  const bool useHttps = url.startsWith("https://");
  HTTPClient http;
  http.setConnectTimeout(HTTP_TIMEOUT_MS);
  http.setTimeout(HTTP_TIMEOUT_MS);
  http.setReuse(false);

  WiFiClient plainClient;
  WiFiClientSecure secureClient;
  bool started = false;
  if (useHttps) {
    // TODO: validar certificado raíz en el prototipo físico
    secureClient.setInsecure();
    started = http.begin(secureClient, url);
  } else {
    started = http.begin(plainClient, url);
  }

  if (!started) {
    http.end();
    return HTTPC_ERROR_CONNECTION_REFUSED;
  }

  JsonDocument document;
  document["deviceId"] = DEVICE_ID;
  document["distanceCm"] = reading.distanceCm;
  String body;
  serializeJson(document, body);

  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-device-token", DEVICE_TOKEN);
  const int statusCode = http.POST(body);
  if (statusCode < 0 && useHttps) {
    // Diagnóstico: separa fallo de DNS, de conexión TCP y de TLS.
    String host = url.substring(8);
    const int slash = host.indexOf('/');
    if (slash > 0) {
      host.remove(slash);
    }
    IPAddress resolved;
    const bool dnsOk = WiFi.hostByName(host.c_str(), resolved);
    char tlsError[100] = {};
    const int tlsCode = secureClient.lastError(tlsError, sizeof(tlsError));
    Serial.printf("[%s] diag: dns=%s ip=%s tls=%d %s\n", DEVICE_ID, dnsOk ? "ok" : "FALLA",
                  dnsOk ? resolved.toString().c_str() : "-", tlsCode, tlsError);
  }
  http.end();
  return statusCode;
}

PostResult classifyPostResult(int statusCode) {
  if (statusCode >= 200 && statusCode < 300) {
    statusPulseUntil = millis() + STATUS_PULSE_MS;
    return PostResult::Success;
  }
  if (statusCode == 401) {
    Serial.printf("[%s] Error 401: DEVICE_TOKEN inválido o no autorizado\n", DEVICE_ID);
    authorizationRejected = true;
    clearPendingReadings();
    return PostResult::Unauthorized;
  }
  if (statusCode == 404) {
    Serial.printf("[%s] Error 404: DEVICE_ID no vinculado a un tanque en el backend\n", DEVICE_ID);
    return PostResult::NotFound;
  }
  if (statusCode <= 0 || statusCode >= 500) {
    Serial.printf("[%s] Error de envío HTTP=%d; se reintentará en el siguiente ciclo\n", DEVICE_ID, statusCode);
    return PostResult::TransientFailure;
  }

  Serial.printf("[%s] Error HTTP=%d; lectura descartada (no transitorio)\n", DEVICE_ID, statusCode);
  return PostResult::PermanentFailure;
}

int flushPendingReadings() {
  while (queueCount > 0 && !authorizationRejected) {
    const Reading pending = pendingReadings[queueHead];
    const int statusCode = postReading(pending);
    const PostResult result = classifyPostResult(statusCode);

    if (result == PostResult::TransientFailure || result == PostResult::Unauthorized) {
      return statusCode;
    }
    if (result == PostResult::NotFound) {
      clearPendingReadings();
      return statusCode;
    }
    discardOldestReading();
  }
  return 0;
}

int sendOrQueueCurrentReading(const Reading &reading) {
  if (WiFi.status() != WL_CONNECTED) {
    enqueueReading(reading);
    return HTTPC_ERROR_NOT_CONNECTED;
  }
  if (authorizationRejected) {
    return 401;
  }

  if (queueCount > 0) {
    const int queuedStatus = flushPendingReadings();
    if (queuedStatus != 0) {
      const PostResult queuedResult = (queuedStatus == 401)
          ? PostResult::Unauthorized
          : (queuedStatus == 404 ? PostResult::NotFound : PostResult::TransientFailure);
      if (queuedResult == PostResult::TransientFailure) {
        enqueueReading(reading);
      }
      return queuedStatus;
    }
  }

  const int statusCode = postReading(reading);
  const PostResult result = classifyPostResult(statusCode);
  if (result == PostResult::TransientFailure) {
    enqueueReading(reading);
  }
  return statusCode;
}

void serviceWifi(uint32_t now) {
  const bool connected = WiFi.status() == WL_CONNECTED;
  if (connected && !lastWifiConnected) {
    Serial.printf("[%s] WiFi conectado; IP=%s\n", DEVICE_ID, WiFi.localIP().toString().c_str());
  } else if (!connected && lastWifiConnected) {
    Serial.printf("[%s] WiFi desconectado; intentando reconectar\n", DEVICE_ID);
  }

  if (!connected && static_cast<uint32_t>(now - lastWifiRetryAt) >= WIFI_RETRY_INTERVAL_MS) {
    lastWifiRetryAt = now;
    WiFi.reconnect();
  }
  lastWifiConnected = connected;
}

void serviceStatusLed(uint32_t now) {
  if (WiFi.status() != WL_CONNECTED) {
    digitalWrite(PIN_LED_STATUS, HIGH);
    return;
  }

  const bool pulseActive = static_cast<int32_t>(statusPulseUntil - now) > 0;
  digitalWrite(PIN_LED_STATUS, pulseActive ? HIGH : LOW);
}

void printReadingResult(float distanceCm, float localPercent, int statusCode) {
  Serial.printf("[%s] distancia=%.1f cm local=%.0f%% envío=%d\n",
                DEVICE_ID, distanceCm, localPercent, statusCode);
}

void processMeasurementCycle() {
  float distanceCm = 0.0F;
  if (!measureMedianDistance(distanceCm)) {
    return;
  }

  const float localPercent = calculateLocalPercent(distanceCm);
  updateLevelLeds(localPercent);
  const Reading currentReading = {distanceCm};
  const int statusCode = sendOrQueueCurrentReading(currentReading);
  printReadingResult(distanceCm, localPercent, statusCode);
}

}  // namespace

void setup() {
  Serial.begin(115200);

  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  pinMode(PIN_LED_LOW, OUTPUT);
  pinMode(PIN_LED_MID, OUTPUT);
  pinMode(PIN_LED_HIGH, OUTPUT);
  pinMode(PIN_LED_STATUS, OUTPUT);
  digitalWrite(PIN_TRIG, LOW);
  setLevelLeds(false, false, false);
  digitalWrite(PIN_LED_STATUS, LOW);

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD, WIFI_CHANNEL);
  lastWifiRetryAt = millis();

  Serial.printf("[%s] firmware AquaSense iniciado\n", DEVICE_ID);
}

void loop() {
  const uint32_t now = millis();
  serviceWifi(now);
  serviceStatusLed(now);
  serviceErrorBlink(now);

  if (firstMeasurement || static_cast<uint32_t>(now - lastMeasurementAt) >= SEND_INTERVAL_MS) {
    firstMeasurement = false;
    lastMeasurementAt = now;
    processMeasurementCycle();
  }
}
