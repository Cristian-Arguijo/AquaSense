# Firmware del sensor AquaSense (Wokwi)

Firmware para el ESP32 simulado que mide la distancia con el HC-SR04 y envía la lectura cruda al backend. El backend calcula el porcentaje y los litros; los LEDs solo muestran una referencia local.

El proyecto de PlatformIO/Wokwi está en `Circuito/` (esta carpeta), no dentro de `mobile/`. El diagrama y el cableado se conservan; el LED azul indica `STATUS`, no controla una bomba.

> **Estado de integración:** el backend recibe `POST /api/readings` y la app muestra las lecturas. Para que el firmware guarde lecturas, su `deviceId` (`AQS-000123`) debe estar **vinculado a un tanque** (se hace desde la app: tanque «Con sensor») y su token debe coincidir con `DEVICE_TOKENS` de `backend/.env`. Guía completa de arranque: [`../AGENTS.md`](../AGENTS.md) y [`../GUIA_COMPANEROS.md`](../GUIA_COMPANEROS.md).

## Requisitos

- Visual Studio Code con las extensiones **PlatformIO IDE** y **Wokwi Simulator**.
- PlatformIO Core disponible como `pio` en la terminal integrada.
- Python 3.11 o superior para iniciar el backend.

## Configuración local

Abre la raíz del repositorio y copia la plantilla ignorada por Git:

```powershell
Copy-Item .\Circuito\src\config.example.h .\Circuito\src\config.h
```

Edita `Circuito/src/config.h`:

- `WIFI_SSID = "Wokwi-GUEST"`, contraseña vacía y canal `6`.
- `BACKEND_BASE_URL`: `http://host.wokwi.internal:8000` (ya viene así en la plantilla; es tu laptop vista desde Wokwi, sin túnel).
- `DEVICE_ID = "AQS-000123"`.
- `DEVICE_TOKEN`: el mismo valor configurado para ese ID en `DEVICE_TOKENS` dentro de `backend/.env`.
- `SEND_INTERVAL_MS`: entre 5000 y 10000 ms.
- `TANK_USABLE_HEIGHT_CM`: altura útil para los indicadores locales.

El archivo `src/config.h` está excluido de Git. No escribas tokens reales en `config.example.h`, en `diagram.json` ni en el README. Para la demo, el valor inicial `token-de-prueba` de la plantilla coincide con el de `backend/.env.example`; cámbialo en ambos si vas a usar otro.

## Orden recomendado de arranque

### 1. Iniciar el backend (en tu laptop)

Primera vez, desde la raíz del repositorio:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

El `.env.example` ya trae `DEVICE_TOKENS=AQS-000123:token-de-prueba`, que coincide con la plantilla del firmware. Enciende la API (cada vez):

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Comprueba `http://localhost:8000/health`. No cierres esta terminal y no abras un segundo `uvicorn`.

### 2. Vincular el tanque desde la app

En la app: **Con sensor** → `AQS-000123` → **Vincular**. Sin este paso el firmware recibe `Error 404`.

### 3. Compilar

```powershell
cd Circuito
pio run
```

Debe generar `.pio/build/esp32dev/firmware.bin` y `firmware.elf` (rutas de `wokwi.toml`). Si `pio` no se reconoce: `& "$env:USERPROFILE\.platformio\penv\Scripts\pio.exe" run`.

### 4. Iniciar la simulación en Wokwi

Abre la carpeta `Circuito/` en VS Code → **F1** → **Wokwi: Start Simulator**. Usa el control de distancia del HC-SR04 para variar el nivel (120 cm vacío, 60 cm mitad, 6 cm o menos lleno). Monitor Serial a 115200 baudios. Deja visible la pestaña del simulador; si se pausa, pulsa play.

### 5. Ver el resultado en la app

La app (APK) debe estar abierta en primer plano. En Inicio: «Backend conectado · sensor en línea». No ejecutes `backend/scripts/simulate_arrival.py` al mismo tiempo: mezclaría lecturas del mismo sensor.

## Cómo llega Wokwi a tu backend (y por qué no usamos túnel)

La extensión de Wokwi para VS Code incluye una **pasarela privada**: el ESP32 simulado recibe la IP `10.13.37.2` y puede llegar a tu laptop con el nombre `host.wokwi.internal`. Por eso el firmware usa `http://host.wokwi.internal:8000`: sin cuenta, sin HTTPS y sin URL que cambie.

Se probaron túneles públicos y **no sirven**:
- `cloudflared` (quick tunnel): Cloudflare responde `429` a veces y, además, dentro de Wokwi falla el cifrado HTTPS (`tls=-80`), así que el envío da `-1`.
- Pinggy gratuito: muestra una página de aviso en lugar de pasar la petición al backend.

Verificado solo en la laptop del autor; si en otra máquina el envío da `-1`, revisa que el backend esté encendido con `--host 0.0.0.0` y el firewall del puerto 8000:

```powershell
netsh advfirewall firewall add rule name="AquaSense API 8000" dir=in action=allow protocol=TCP localport=8000 profile=any
```

## Qué hace el firmware

- Cada ciclo toma cinco muestras, espera 50 ms entre ellas, descarta muestras sin eco o fuera de 2–400 cm y usa la mediana.
- Envía solo `deviceId` y `distanceCm`; la marca de tiempo la debe añadir el servidor.
- Al no tener Wi‑Fi o ante errores de red/5xx, mantiene hasta diez lecturas recientes en una cola circular en RAM. Si se llena, reemplaza la más antigua. La cola se pierde al reiniciar el ESP32.
- Un 401 detiene los envíos hasta reiniciar el firmware; un 404 se registra sin reintentar esa lectura.
- El LED azul `STATUS` queda encendido sin Wi‑Fi y parpadea brevemente tras un POST exitoso. Los LEDs rojo, amarillo y verde muestran el porcentaje local; no controlan una bomba.
- Si la URL del backend fuera `https://`, se usa `WiFiClientSecure.setInsecure()` solo en este MVP (no valida el certificado). No uses esto en un dispositivo físico de producción. Con `host.wokwi.internal` se usa HTTP simple.
- El tiempo de espera HTTP es de 10 s; si falla el envío HTTPS, imprime una línea `diag:` con DNS y el código TLS.

La línea de lectura del monitor se parece a:

```text
[AQS-000123] distancia=45.6 cm local=62% envío=201
```

Nunca muestra el token.

## Pruebas de verificación

Estas pruebas requieren que el backend tenga `POST /api/readings` activo, que el token sea válido y que el dispositivo esté vinculado a un tanque. Un 404 `DEVICE_NOT_LINKED` indica que falta el vínculo en la base de datos; un 404 de ruta indica que el proceso de backend está desactualizado.

| Prueba | Acción | Resultado esperado |
|---|---|---|
| Tanque vacío | Ajusta distancia a la altura útil, por ejemplo 120 cm. | `local=0%`, LED rojo y lectura enviada al backend. |
| Nivel medio | Ajusta distancia a la mitad de la altura, por ejemplo 60 cm. | Cerca de `local=50%`, LED amarillo. |
| Tanque casi lleno | Ajusta distancia pequeña, por ejemplo 2 cm. | Cerca de `local=98%`, LED verde. |
| Sin eco | Aleja el objetivo fuera del rango o deja de reflejar el pulso. | Serial indica `sin eco`, el LED rojo parpadea y no se envía esa lectura. |
| Wi‑Fi desconectado | Desconecta el AP si tu configuración de Wokwi lo permite. | LED azul fijo, lecturas encoladas y reintentos de conexión; al volver la red, se envían las pendientes. |
| Token inválido | Cambia temporalmente `DEVICE_TOKEN`, compila y reinicia Wokwi. | Serial indica `Error 401`; no se encola ni reintenta hasta reiniciar el firmware. Restaura el token al terminar. |
| Dispositivo sin vincular | Usa un `DEVICE_ID` que el backend no tenga vinculado. | Serial indica `Error 404`; esa lectura no se reintenta. |
| Backend apagado o error 5xx | Detén FastAPI mientras Wokwi sigue activo y luego restáuralos. | Se informa el error, se encolan hasta diez lecturas y se reintentan al recuperar conexión. |

## Nota sobre la pasarela pública

La pasarela pública de Wokwi puede ser monitoreada. Envía únicamente lecturas de prueba; no envíes datos reales de personas, hogares ni clientes.
