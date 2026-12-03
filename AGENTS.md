# AquaSense: cómo encender el proyecto (para agentes de IA y personas)

Proyecto de monitoreo de agua con tres piezas. Lee esto **antes** de tocar o encender nada.

| Pieza | Carpeta | Qué es |
|---|---|---|
| App móvil | `mobile/` | Expo SDK 58 / React Native. En el celular se usa un **APK** ya compilado (no hace falta Expo Go). |
| Backend | `backend/` | FastAPI + SQLite. Recibe lecturas, calcula nivel y genera alertas. **Único backend oficial.** |
| Sensor | `Circuito/` | ESP32 simulado en Wokwi (PlatformIO). `server/` es una alternativa Express **no usada**. |

Idioma del equipo: español. Máquina típica: Windows + PowerShell.

## Flujo validado (el que se probó de punta a punta)
El celular con el **APK** habla con el backend que corre en la **laptop**; Wokwi, en la misma laptop, envía las lecturas.

### 1. Backend (una terminal que se queda abierta)
Primera vez (crea el entorno; sin esto `Activate.ps1` no existe):
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```
Cada vez que se enciende:
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
- `--host 0.0.0.0` es obligatorio: sin él el celular no llega.
- Comprobar: `http://localhost:8000/health` → `{"status":"ok","database":"ok"}`.
- Si `Activate.ps1` está bloqueado: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
- No arrancar un segundo uvicorn: el puerto 8000 ya estaría ocupado.
- Pruebas del backend: `python -m pytest`.
- El sensor de demo ya viene en `backend/.env.example`: `DEVICE_TOKENS=AQS-000123:token-de-prueba`.

### 2. IP de la laptop
`ipconfig` → **Adaptador de LAN inalámbrica Wi-Fi → Dirección IPv4** (p. ej. `192.168.0.6`).
No usar la de adaptadores virtuales (`192.168.56.x` de VirtualBox, WSL, etc.): el celular no la alcanza.
Prueba: abrir `http://IP:8000/health` en el navegador **del celular** (misma red Wi-Fi). Si no abre: firewall (abajo) o red que aísla equipos (usar hotspot del celular).

### 3. APK en el celular
1. Instalar el APK.
2. **Continuar sin cuenta**.
3. En la configuración, ir a **Simulador IoT → Conexión del backend**, escribir `http://IP:8000` (con `http://`, sin `/` final) y **Guardar URL**.
   En el APK antiguo el botón no mostraba confirmación aunque guardara; en el nuevo muestra «backend conectado ✓» o el motivo del fallo.
4. Cerrar la app por completo y abrirla de nuevo.
5. Crear el tanque: Paso 1 (nombre, capacidad) → Paso 2 **«Con sensor»** → código `AQS-000123` → **Vincular** → **Ir a mi panel**.

⚠️ **Error más común:** elegir «Sin sensor» o dejar un tanque simulado. Un tanque simulado **nunca** habla con el backend, aunque se guarde la URL. Si en Inicio no dice **«Backend conectado · sensor en línea»**, el tanque no está vinculado: borrar datos de la app (Ajustes del teléfono → Apps → AquaSense → Almacenamiento → Borrar datos) y rehacer el paso 5.

Cómo leer el estado en Inicio:
- «Modo local · simulación activa» → tanque simulado, no vinculado.
- «Modo local · backend sin conexión» → la app no alcanza el backend o el tanque no existe en este backend.
- «Backend conectado · sensor sin señal» → vinculado, aún no llegan lecturas.
- «Backend conectado · sensor en línea» → todo bien.

Comprobación en la terminal de uvicorn: al vincular deben salir `POST /api/auth/...` y `POST /api/tanks/link` desde la IP del celular. Si solo salen `GET /health`, la app no está llegando al backend.

La app consulta cada 5 s **solo en primer plano**. No hay notificaciones push: las alertas se ven dentro de la app.

### 4. Sensor: elegir UNA de las dos fuentes de lecturas
Un dispositivo (`AQS-000123`) solo puede estar en un tanque y **no se deben ejecutar las dos fuentes a la vez**.

**A) Script (sin Wokwi, lo más rápido).** Con el tanque ya vinculado:
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python scripts/simulate_arrival.py --token token-de-prueba --interval 2
```
Dura ~1 min (`--fast` lo acorta). Genera: nivel bajo → llegó el agua → tanque lleno → nivel bajo (4 alertas), historial y llegada con litros.
Si da `404 DEVICE_NOT_LINKED`: el tanque no está vinculado (repetir el paso 3.5).

**B) Wokwi (ESP32 simulado en VS Code).** Requisitos: extensiones **PlatformIO IDE** y **Wokwi Simulator**.
```powershell
Copy-Item .\Circuito\src\config.example.h .\Circuito\src\config.h
cd Circuito
pio run
```
- `config.h` ya trae `BACKEND_BASE_URL = "http://host.wokwi.internal:8000"`: **no hace falta túnel ni cuenta**. La extensión de Wokwi expone la laptop como `host.wokwi.internal` mediante su pasarela privada (el ESP32 obtiene `IP=10.13.37.2`).
- Abrir la carpeta `Circuito/` en VS Code → `F1` → **Wokwi: Start Simulator** (acepta la licencia gratuita si la pide).
- Clic en el sensor HC-SR04 para cambiar la distancia (120 cm = vacío, 60 cm = mitad, ≤6 cm = lleno).
- Serial correcto: `[AQS-000123] distancia=60.0 cm local=50% envío=201`. (`201` = lectura creada.)
- Si `pio` no se reconoce: `$env:USERPROFILE\.platformio\penv\Scripts\pio.exe run`.
- Si se cambia `config.h`, hay que recompilar (`pio run`) y reiniciar Wokwi.
- Si el simulador se ve pausado, dejar visible su pestaña y pulsar play.

Serial → causa:
| Serial | Causa |
|---|---|
| `envío=-4` (solo el primero) | Aún sin Wi-Fi; normal. |
| `envío=-1` | No llega al backend: firewall del puerto 8000, backend apagado o `BACKEND_BASE_URL` mal. |
| `Error 404` | El dispositivo no está vinculado (hacer el paso 3.5). |
| `Error 401` | `DEVICE_TOKEN` de `config.h` ≠ `DEVICE_TOKENS` de `backend/.env`. |
| `sin eco` / `fuera de rango` | Distancia fuera de 2–400 cm. |

### Túnel público (solo plan B, normalmente NO hace falta)
Los túneles `cloudflared`/Pinggy **no funcionaron** con Wokwi: Cloudflare limita las solicitudes (`429`) y el cifrado HTTPS falla dentro del simulador (`tls=-80`); el túnel gratuito de Pinggy muestra una página de aviso. Usar `host.wokwi.internal`. Un túnel solo serviría para que la **app** llegue al backend desde otra red; para eso es más simple el hotspot del celular.

## Firewall de Windows (si el celular no abre `/health`)
PowerShell **como administrador**:
```powershell
netsh advfirewall firewall add rule name="AquaSense API 8000" dir=in action=allow protocol=TCP localport=8000 profile=any
```

## Repetir la prueba desde cero
1. Parar uvicorn (`Ctrl+C`), borrar `backend/aquasense.db`, volver a arrancarlo.
2. En la app: borrar datos de la app (o **Ajustes → Desvincular sensor**) y repetir el paso 3.
3. Un backend nuevo NO recuerda tanques ni alertas.

## Reglas para agentes que modifiquen el repo
- Responder en español. No cambiar el diseño de pantallas sin necesidad. Mantenerlo simple.
- **No** hacer commit ni push sin que el usuario lo pida. Nunca `push --force`.
- No subir `.env`, `Circuito/src/config.h`, `*.db`, `node_modules`, `.venv` (ya están en `.gitignore`).
- No matar procesos en masa por puerto; detener solo los que se arrancaron.
- Antes de decir «funciona», distinguir lo **verificado** (pruebas, logs, pantalla) de lo **no verificado**.
- App: `mobile/AGENTS.md` (reglas de Expo). Comprobaciones: `cd mobile; npx tsc --noEmit`; backend: `python -m pytest`.
- Documentación: `INICIO_RAPIDO.md`, `GUIA_COMPANEROS.md`, `backend/README.md`, `Circuito/README.md`.

## Límites conocidos
- Las sesiones son simuladas (correo sin contraseña); la app no lleva llaves de administrador.
- El backend devuelve ≤500 lecturas por consulta; «marcar como no leída» es solo local.
- Si se borra la base del backend con la app abierta, hay que reiniciar la app (no re-inicia sesión sola).
- Sin notificaciones push (requeriría servicio push y un development build).
- Verificado de punta a punta: backend + app (APK) + script, y Wokwi enviando lecturas (`envío=201`) por `host.wokwi.internal` en la laptop del autor. No verificado en otras laptops.
