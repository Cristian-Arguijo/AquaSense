# Backend AquaSense

API FastAPI para vincular dispositivos, recibir mediciones del ESP32 y consultar el nivel e historial de los tanques.

## Preparación y arranque en Windows PowerShell

Desde la raíz del repositorio:

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Configura valores privados para `ADMIN_KEY`, `APP_API_KEY` y `DEVICE_TOKENS` en `backend/.env`. Arranca el backend en una primera terminal:

```powershell
uvicorn app.main:app --port 8000 --reload
```

En una segunda terminal PowerShell, desde `backend/`, inicia el túnel:

```powershell
cloudflared tunnel --protocol http2 --url http://localhost:8000
```

Orden recomendado: **backend → túnel → actualizar URL en firmware/app → simulación Wokwi → app móvil**. La API local está en `http://localhost:8000`, salud en `/health` y documentación en `/docs`.

### Si se reinicia el túnel

1. Deja el backend corriendo y vuelve a ejecutar `cloudflared tunnel --protocol http2 --url http://localhost:8000`.
2. Copia la nueva URL HTTPS que imprime cloudflared, con formato `https://xxxx.trycloudflare.com`.
3. Sustituye la URL base anterior por esa URL en la configuración del firmware Wokwi y en la configuración de la app móvil.
4. Guarda/aplica ambos cambios, reinicia la simulación Wokwi y vuelve a abrir o actualizar la app. Comprueba `/health` usando la nueva URL.

## Vincular un dispositivo

`POST /api/devices/link` requiere `x-admin-key` y crea o actualiza el tanque y su vínculo de forma idempotente. El mismo dispositivo no puede moverse a otro tanque mediante esta ruta (responde `409`).

```powershell
$base = "http://localhost:8000"
$admin = "valor-de-ADMIN_KEY-en-.env"
$appKey = "valor-de-APP_API_KEY-en-.env"
$deviceToken = "token-de-DEVICE_TOKENS-en-.env"
$link = @{ deviceId = "AQS-000123"; tankId = "tank-1"; name = "Cisterna casa"; capacityLiters = 1000; usableHeightCm = 120; lowThresholdPercent = 20 } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$base/api/devices/link" -Headers @{ "x-admin-key" = $admin } -ContentType "application/json" -Body $link
```

Resultado esperado: `deviceId` igual a `AQS-000123`, `tankId` igual a `tank-1` y mensaje `Dispositivo vinculado correctamente.`

## Verificación de extremo a extremo

Los ejemplos usan PowerShell desde `backend/`. Para ejecutar las mismas llamadas contra el túnel, cambia `$base` por la URL HTTPS actual.

Equivalentes con `curl.exe` (sustituye los valores de las llaves por los de `.env`):

```powershell
curl.exe "$base/health"
curl.exe -X POST "$base/api/devices/link" -H "x-admin-key: $admin" -H "Content-Type: application/json" -d '{"deviceId":"AQS-000123","tankId":"tank-1","name":"Cisterna casa","capacityLiters":1000,"usableHeightCm":120,"lowThresholdPercent":20}'
curl.exe -X POST "$base/api/readings" -H "x-device-token: $deviceToken" -H "Content-Type: application/json" -d '{"deviceId":"AQS-000123","distanceCm":45.6}'
curl.exe "$base/api/tanks/tank-1/level" -H "x-app-key: $appKey"
curl.exe "$base/api/tanks/tank-1/readings?limit=50" -H "x-app-key: $appKey"
```

Resultados esperados: salud `ok`; vínculo confirmado; lectura aceptada con valores calculados; nivel con sus campos actuales; historial como lista en orden descendente por fecha.

### Salud

```powershell
Invoke-RestMethod -Uri "$base/health"
```

Esperado: `status: ok`, `database: ok`.

### Vincular tanque y dispositivo

Usa el bloque `$link` y la llamada `POST /api/devices/link` de la sección anterior. Esperado: confirmación del vínculo; repetirla no crea duplicados.

### Enviar una lectura

```powershell
$reading = @{ deviceId = "AQS-000123"; distanceCm = 45.6 } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$base/api/readings" -Headers @{ "x-device-token" = $deviceToken } -ContentType "application/json" -Body $reading
```

Esperado: `readingId`, `levelCm`, `percent`, `liters`, `createdAt` y el mensaje `Lectura recibida y guardada.`. El backend guarda la distancia cruda y calcula el nivel usando la media móvil de hasta tres mediciones.

### Consultar nivel

```powershell
Invoke-RestMethod -Uri "$base/api/tanks/tank-1/level" -Headers @{ "x-app-key" = $appKey }
```

Esperado: `tankId`, `percent`, `liters`, `distanceCm`, `serviceState`, `lastReadingAt` y `sensorOnline`. Sin lecturas, el nivel devuelve ceros, `distanceCm` y `lastReadingAt` nulos, `sin_agua` y `sensorOnline: false`.

### Consultar historial

```powershell
Invoke-RestMethod -Uri "$base/api/tanks/tank-1/readings?limit=50" -Headers @{ "x-app-key" = $appKey }
```

Esperado: lista de lecturas del tanque desde la más reciente a la más antigua. Se pueden añadir `from` y `to` con fechas ISO 8601, por ejemplo `?from=2026-12-02T00:00:00Z&to=2026-12-03T00:00:00Z&limit=100`.

## Seguridad y configuración

- `POST /api/devices/link`: header `x-admin-key` comparado con `ADMIN_KEY`.
- `POST /api/readings`: header `x-device-token`, validado contra `DEVICE_TOKENS` (`device-id:token,otro-id:token`).
- `GET /api/tanks/{tank_id}/level` y `/readings`: header `x-app-key`, comparado con `APP_API_KEY`.
- `SENSOR_ONLINE_MINUTES` controla cuándo una lectura deja de considerar el sensor en línea (por defecto, 2 minutos).
- La base predeterminada es SQLite (`aquasense.db`); `DATABASE_URL` permite otro motor SQLAlchemy con su driver instalado.
- `python seed.py` crea o actualiza de forma idempotente `tank-1` y su vínculo con `AQS-000123`.

Las pruebas automatizadas se ejecutan desde `backend/` con `python -m pytest`.

## Usuarios y sesión (base para cuentas reales)

La app ya no lleva llaves de administrador ni de lectura. Abre sesión con su correo y trabaja con un token:

| Ruta | Quién | Qué hace |
|---|---|---|
| `POST /api/auth/demo-session` | cualquiera | `{ name, email, authMethod: google/email/guest }` → `{ user, token, tanks }`. Crea o recupera al usuario por su correo. |
| `POST /api/devices/link` | `x-user-token` o `x-admin-key` | Un usuario vincula un dispositivo a **su** tanque (el tanque nuevo queda a su nombre). |
| `GET /api/tanks` | `x-user-token` (o llaves) | Lista los tanques del usuario (con las llaves, todos). |
| `GET /api/tanks/{id}/level` y `/readings` | `x-user-token` (o llaves) | Solo el dueño del tanque (403 si es de otra cuenta). |

- Las llaves `x-admin-key` / `x-app-key` siguen funcionando para `curl`, `seed.py` y clientes antiguos; los tanques creados con ellas no tienen dueño.
- **La sesión es simulada:** no pide contraseña ni verifica el correo, así que quien conozca un correo obtiene su token. `POST /api/auth/demo-session` es el único punto que hay que reemplazar por un inicio de sesión real (contraseña, Google OAuth, etc.); el resto ya trabaja con el token.
- Bases de datos existentes: al arrancar se añade sola la columna `tanks.user_id` (no hay migraciones con Alembic todavía).

## Alertas y llegadas del servicio

El backend detecta los eventos al procesar cada lectura (en la misma petición de `POST /api/readings`, sin tareas diferidas), usando el nivel **suavizado** (media móvil). La app solo los muestra.

| Evento | Regla (valores por defecto, ajustables por variable de entorno) |
|---|---|
| Llegada del agua | Sube al menos 3 puntos en 3 lecturas sin bajadas mayores a 0.5, **o** un salto único de 10 puntos. Termina tras 3 lecturas sin subir o al llenarse; guarda hora de fin y litros ganados. Una llegada abierta no genera otra alerta. |
| Nivel bajo | Cruza hacia abajo el umbral del tanque (`lowThresholdPercent`); se rearma sobre umbral + 5. Si la primera lectura ya está por debajo, también avisa. |
| Tanque lleno | Cruza hacia arriba 95 %; se rearma bajo 90 %. |

Variables: `ARRIVAL_MIN_RISE_PCT`, `ARRIVAL_WINDOW`, `NOISE_TOLERANCE_PCT`, `ARRIVAL_JUMP_PCT`, `ARRIVAL_END_READINGS`, `LOW_REARM_MARGIN_PCT`, `FULL_THRESHOLD_PCT`, `FULL_REARM_PCT`. Una distancia mayor que la altura útil + 5 % se guarda pero no cuenta para detectar eventos.

Endpoints (`x-user-token`, solo el dueño del tanque; las llaves siguen valiendo para `curl`):

| Ruta | Función |
|---|---|
| `GET /api/tanks/{id}/alerts?since=&unread=&limit=` | Alertas, las más recientes primero (`since` inclusivo, `limit` máx. 200). |
| `POST /api/tanks/{id}/alerts/{alertId}/read` · `POST .../alerts/read-all` | Marcar leída(s). Requieren usuario o llave de administrador. |
| `GET /api/tanks/{id}/arrivals?from=&to=&limit=` | Llegadas: inicio, fin, litros ganados y `open`. |
| `PATCH /api/tanks/{id}` | `{ "lowThresholdPercent": 5-90, "name"? }`. |
| `GET /api/tanks/{id}/level` | Ahora incluye `unreadAlertsCount` y el `serviceState` guardado por el detector. |

Los textos de las alertas (en español, sin prometer suministro) los genera el backend para que todos los clientes muestren lo mismo.

### Ensayo de la demostración sin Wokwi
```powershell
python scripts/simulate_arrival.py --link --admin-key <ADMIN_KEY> --token <DEVICE_TOKEN> --interval 2 --tank-id tank-demo --app-key <APP_API_KEY>
```
Envía: nivel bajo → llegada gradual → tanque lleno → consumo → nivel bajo (`--fast` para ir rápido; `--height` y `--capacity` si el tanque es otro). Sin `--link`, el dispositivo debe estar vinculado desde la app.
