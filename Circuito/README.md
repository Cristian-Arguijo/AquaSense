# Firmware del sensor AquaSense (Wokwi)

Firmware para el ESP32 simulado que mide la distancia con el HC-SR04 y envía la lectura cruda al backend. El backend calcula el porcentaje y los litros; los LEDs solo muestran una referencia local.

El proyecto de PlatformIO/Wokwi está en `Circuito/` (esta carpeta), no dentro de `mobile/`. El diagrama y el cableado se conservan; el LED azul indica `STATUS`, no controla una bomba.

> **Estado de integración:** el backend ya recibe `POST /api/readings`. Para que el firmware guarde lecturas, su `deviceId` debe estar vinculado a un tanque en la base de datos y su token debe coincidir con `DEVICE_TOKENS`. La ruta de vinculación aún está pendiente. La app tampoco mostrará estas lecturas hasta completar su conexión al backend.

## Requisitos

- Visual Studio Code con las extensiones **PlatformIO IDE** y **Wokwi Simulator**.
- PlatformIO Core disponible como `pio` en la terminal integrada.
- Python 3.11 o superior para iniciar el backend.
- `cloudflared` para publicar el backend local mediante un quick tunnel.

## Configuración local

Abre la raíz del repositorio y copia la plantilla ignorada por Git:

```powershell
Copy-Item .\Circuito\src\config.example.h .\Circuito\src\config.h
```

Edita `Circuito/src/config.h`:

- `WIFI_SSID = "Wokwi-GUEST"`, contraseña vacía y canal `6`.
- `BACKEND_BASE_URL`: URL HTTPS del túnel, sin slash final.
- `DEVICE_ID = "AQS-000123"`.
- `DEVICE_TOKEN`: el mismo valor configurado para ese ID en `DEVICE_TOKENS` dentro de `backend/.env`.
- `SEND_INTERVAL_MS`: entre 5000 y 10000 ms.
- `TANK_USABLE_HEIGHT_CM`: altura útil para los indicadores locales.

El archivo `src/config.h` está excluido de Git. No escribas tokens reales en `config.example.h`, en `diagram.json` ni en el README. Para la demo, el valor inicial `token-de-prueba` de la plantilla coincide con el de `backend/.env.example`; cámbialo en ambos si vas a usar otro.

## Orden recomendado de arranque

### 1. Iniciar el backend

En PowerShell, desde la raíz del repositorio, prepara el entorno la primera vez:

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edita `backend/.env` y configura `ADMIN_KEY`, `APP_API_KEY` y `DEVICE_TOKENS`. El token debe coincidir con `DEVICE_TOKEN` en `Circuito/src/config.h`.

Inicia la API desde `backend/`:

```powershell
uvicorn app.main:app --port 8000 --reload
```

Comprueba `http://127.0.0.1:8000/health`. No cierres esta terminal mientras uses el túnel.

### 2. Instalar e iniciar el quick tunnel

Instala Cloudflare Tunnel en Windows:

```powershell
winget install Cloudflare.cloudflared
```

Abre otra terminal y ejecuta:

```powershell
cloudflared tunnel --url http://localhost:8000
```

El comando mostrará una URL como `https://xxxx.trycloudflare.com`. Déjalo ejecutándose. La URL pública permite que el Wokwi alojado en la nube alcance el backend local; el tramo del túnel hacia FastAPI sigue usando HTTP en `localhost:8000`.

### 3. Actualizar la URL y compilar

Pega la URL exacta del túnel en `BACKEND_BASE_URL` de `Circuito/src/config.h`, sin slash al final. Abre una terminal en la carpeta `Circuito/` y compila:

```powershell
cd Circuito
pio run
```

La compilación debe generar `.pio/build/esp32dev/firmware.bin` y `firmware.elf`, que son las rutas definidas en `wokwi.toml`.

### 4. Iniciar la simulación en Wokwi

Abre la carpeta `Circuito/` en VS Code. Inicia o reinicia **Wokwi Simulator** para que cargue el firmware recién compilado. Usa el control de distancia del HC-SR04 para variar el nivel. El monitor Serial trabaja a 115200 baudios.

### 5. Abrir la app

Desde otra terminal, ejecuta la app:

```powershell
cd mobile
npx expo start -c
```

La lectura física/simulada no aparecerá en la app hasta completar su integración con el backend. No confundas el simulador local actual de la app con datos que ya hayan llegado por la API.

## Qué hace el firmware

- Cada ciclo toma cinco muestras, espera 50 ms entre ellas, descarta muestras sin eco o fuera de 2–400 cm y usa la mediana.
- Envía solo `deviceId` y `distanceCm`; la marca de tiempo la debe añadir el servidor.
- Al no tener Wi‑Fi o ante errores de red/5xx, mantiene hasta diez lecturas recientes en una cola circular en RAM. Si se llena, reemplaza la más antigua. La cola se pierde al reiniciar el ESP32.
- Un 401 detiene los envíos hasta reiniciar el firmware; un 404 se registra sin reintentar esa lectura.
- El LED azul `STATUS` queda encendido sin Wi‑Fi y parpadea brevemente tras un POST exitoso. Los LEDs rojo, amarillo y verde muestran el porcentaje local; no controlan una bomba.
- Para HTTPS de Cloudflare se usa `WiFiClientSecure.setInsecure()` solo en este MVP. No uses esta configuración como seguridad para un dispositivo físico de producción.

La línea de lectura del monitor se parece a:

```text
[AQS-000123] distancia=45.6 cm local=62% envío=200
```

Nunca muestra el token.

## Si se reinicia Cloudflare Tunnel

Cada quick tunnel genera una URL que puede cambiar. Repite estos pasos:

1. Copia la nueva URL `https://....trycloudflare.com` que imprime `cloudflared`.
2. Actualiza `BACKEND_BASE_URL` en `Circuito/src/config.h`.
3. Desde `Circuito/`, ejecuta `pio run`.
4. Detén y vuelve a iniciar Wokwi para cargar el nuevo firmware.
5. Confirma que el backend siga activo y revisa el monitor Serial.

Si cambias también la URL configurada en una app que ya esté conectada al backend, actualízala en su configuración y reinicia Expo con `npx expo start -c` para que tome el nuevo valor.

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
| Backend apagado o error 5xx | Detén FastAPI o el túnel mientras Wokwi sigue activo y luego restáuralos. | Se informa el error, se encolan hasta diez lecturas y se reintentan al recuperar conexión. |
| Túnel reiniciado | Reinicia `cloudflared` y sigue la lista de pasos anterior. | El firmware usa la nueva URL después de compilar y reiniciar la simulación. |

## Nota sobre la pasarela pública

La pasarela pública de Wokwi puede ser monitoreada. Envía únicamente lecturas de prueba; no envíes datos reales de personas, hogares ni clientes.
