# Inicio rápido: usar AquaSense completo

Tres piezas: **app móvil** (`mobile/`), **backend FastAPI** (`backend/`) y el **sensor** (ESP32 simulado en `Circuito/` con Wokwi, o real).
La app funciona sola en *modo local* (sensor simulado); el backend solo hace falta para recibir lecturas de un sensor de verdad.

## Ejecutar con el APK y el celular en la misma Wi-Fi

Este flujo usa el APK ya instalado en el teléfono y el backend ejecutándose en la laptop. No requiere Expo Go ni un túnel público. El celular y la laptop deben estar conectados a la misma Wi-Fi; algunas redes de invitados bloquean la comunicación entre dispositivos, así que en ese caso usa un hotspot.

### 1. Preparar y arrancar el backend en la laptop

Solo la primera vez, abre PowerShell en la raíz del repositorio y ejecuta:

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Si ya existe `backend/.env`, no lo sobrescribas. Confirma que `DEVICE_TOKENS` contenga el ID y token configurados en `Circuito/src/config.h`; no compartas esos valores públicamente.

Cada vez que vayas a usar la app, inicia el servidor:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Deja abierta esa terminal. `--host 0.0.0.0` permite conexiones desde el celular. En la laptop, comprueba que `http://localhost:8000/health` responda con `status: ok` y `database: ok`.

### 2. Encontrar la IP Wi-Fi de la laptop

En otra ventana de PowerShell ejecuta `ipconfig`. Usa la **Dirección IPv4** de **Adaptador de LAN inalámbrica Wi-Fi**; ignora las IP de VMware, VirtualBox, WSL y otros adaptadores virtuales. Por ejemplo, si tu IPv4 es `192.168.2.3`, la URL base es:

```text
http://192.168.2.3:8000
```

Usa `http://`, no `https://`: el servidor local no tiene certificado TLS. Sustituye `192.168.2.3` por la IPv4 real de tu laptop.

Antes de abrir la app, prueba desde el navegador del celular `http://TU-IP:8000/health`. Debe mostrar el estado `ok`. Si no abre, revisa que ambos estén en la misma Wi-Fi y que Windows Firewall permita el puerto 8000. En PowerShell **como administrador**, puedes agregar esta regla:

```powershell
netsh advfirewall firewall add rule name="AquaSense API 8000" dir=in action=allow protocol=TCP localport=8000 profile=private
```

### 3. Configurar el APK y vincular el sensor

1. Abre AquaSense en el celular e inicia sesión o elige **Continuar sin cuenta**.
2. En **Simulador IoT → Conexión del backend**, guarda `http://TU-IP:8000` (sin `/` al final). La URL también puede guardarse en el APK sin recompilar.
3. Crea o configura el tanque con la opción **Con sensor** y vincula el ID del firmware, por ejemplo `AQS-000123`. El dispositivo debe quedar vinculado a un tanque en la base de datos de este backend.
4. Vuelve al panel. La app consulta el nivel cada 5 segundos mientras está abierta y en primer plano.

### 4. Iniciar el sensor

Para el **ESP32 simulado en Wokwi**, deja el backend activo, abre `Circuito/` en VS Code y ejecuta **F1 → Wokwi: Start Simulator**. La configuración de Wokwi usa `http://host.wokwi.internal:8000`; es una dirección especial de la pasarela de Wokwi y no se sustituye por la IP Wi-Fi usada por el APK. En la terminal serie espera envíos HTTP `201` cada pocos segundos.

Para un **ESP32 físico**, configúralo para conectarse a la misma red Wi-Fi que la laptop y usa en el firmware la IP Wi-Fi de la laptop como backend, por ejemplo `http://192.168.2.3:8000`. El `deviceId` y el token del firmware deben coincidir con los configurados en el backend.

En el panel de la app, el sensor debe aparecer en línea después de recibir una lectura. Si pasan más de 2 minutos sin lecturas, el backend lo mostrará fuera de línea.

### Solución rápida de errores

| Síntoma | Revisa |
|---|---|
| El celular no abre `/health` | IP IPv4 del Wi-Fi, backend iniciado con `--host 0.0.0.0`, misma red y firewall de Windows. |
| La API responde `401` al recibir una lectura | Que el token del firmware coincida con la entrada de ese `deviceId` en `DEVICE_TOKENS` de `backend/.env`. Reinicia Uvicorn tras editar `.env`. |
| La API responde `404 DEVICE_NOT_LINKED` | Vincula el `deviceId` del sensor al tanque desde la app; confirma que usas la misma base de datos/backend. |
| La app dice sensor sin señal | Confirma que el firmware envía `201` y que el backend recibe lecturas recientes. |
| La IP empieza con `192.168.63.1` o `192.168.26.1` | Es un adaptador virtual VMware; usa la IPv4 del adaptador Wi-Fi. |

No ejecutes el script `simulate_arrival.py` y Wokwi al mismo tiempo para el mismo dispositivo: ambos enviarían lecturas con el mismo ID.

## 1. Backend (Windows PowerShell)
```powershell
cd backend
py -3.11 -m venv .venv          # o: python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env     # cambia ADMIN_KEY, APP_API_KEY y DEVICE_TOKENS por valores tuyos
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Comprueba `http://localhost:8000/health` → `{"status":"ok"}`. Pruebas: `python -m pytest`.

## 2. App móvil
```powershell
cd mobile
npm install
Copy-Item .env.example .env
```
En `mobile/.env` pon la dirección de tu laptop (la app **no necesita llaves**: abre sesión con el correo de la cuenta y usa el token que recibe):
```
EXPO_PUBLIC_USE_BACKEND=true
EXPO_PUBLIC_API_URL=http://<IP-de-tu-laptop>:8000     # ipconfig → IPv4 del Wi-Fi
```
Luego `npm start` y escanea el QR con Expo Go (celular y laptop en la **misma red**; en redes de universidad que aíslan equipos usa el hotspot del celular).
La URL del backend también se cambia dentro de la app, sin recompilar: **Simulador IoT → Conexión del backend**.
Sin `.env` la app arranca en modo local.

## 3. Vincular un sensor y ver datos
1. En la app: **Continuar sin cuenta** (o crea una cuenta) → Paso 1 (en *Alerta mínima y turno* pon la **altura útil**: distancia del sensor al fondo con el tanque vacío) → Paso 2 **Con sensor** → código `AQS-000123` → **Ir a mi panel**.
2. Envía una lectura como lo haría el ESP32:
```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:8000/api/readings -ContentType 'application/json' `
  -Headers @{ 'x-device-token' = '<token del DEVICE_TOKENS>' } -Body '{"deviceId":"AQS-000123","distanceCm":60}'
```
La app lo muestra en unos 5 s en cualquier pantalla. El backend promedia las últimas 3 lecturas y **genera las alertas** (llegó el agua, nivel bajo, tanque lleno) y el historial de llegadas; la app solo las muestra, con un aviso dentro de la app y el contador en la pestaña Alertas.
Para ensayar el recorrido completo sin Wokwi: `python backend/scripts/simulate_arrival.py --token <DEVICE_TOKEN> --interval 2` (ver `backend/README.md`).
Un dispositivo solo puede estar en un tanque: para repetir la prueba con otro tanque, borra `backend/aquasense.db` y reinicia.

**Misma cuenta en dos celulares:** si entras con el mismo correo en otro celular, la app trae tus tanques del backend y no repite la configuración. El invitado es distinto en cada celular. La sesión es simulada (sin contraseña); ver `backend/README.md` → *Usuarios y sesión*.
Con el ESP32 de Wokwi **no hace falta túnel**: el firmware usa `http://host.wokwi.internal:8000` (ver `Circuito/README.md`). Guía completa y errores frecuentes: `GUIA_COMPANEROS.md` y `AGENTS.md`.

## 4. APK
Descarga el APK ya compilado desde [Google Drive](https://drive.google.com/file/d/1y3jzF95MyD1CWYOPyJYa-eYKmT5XrnwD/view?usp=sharing). Si no puedes abrirlo, solicita al propietario del archivo que habilite el acceso para quienes tengan el enlace.

`cd mobile; npx eas-cli build -p android --profile preview` (en la nube) o `npm run apk:local` (requiere Android SDK; ver `mobile/scripts/build-apk.cjs`).
Las variables `EXPO_PUBLIC_*` del APK van con `eas env` o `mobile/.env` y **quedan dentro de la app**; ya no incluyen llaves de administrador.

## Firewall de Windows
Si el celular no conecta, abre en PowerShell como administrador:
```powershell
netsh advfirewall firewall add rule name="AquaSense API 8000" dir=in action=allow protocol=TCP localport=8000 profile=any
netsh advfirewall firewall add rule name="Expo Metro 8081" dir=in action=allow protocol=TCP localport=8081 profile=any
```

## Notificaciones (decisión de esta fase)
Las alertas llegan **dentro de la app** (aviso, lista y contador). No se usa `expo-notifications` todavía: la app consulta al backend cada 5 s solo en primer plano (en segundo plano se pausa), así que una notificación local no se enteraría de nada cuando la app no está abierta. Avisar con la app cerrada requiere notificaciones **push** (servicio push de Expo + un development build). El punto de enganche ya está listo: `onNewBackendAlert` en `mobile/src/context/AquaSenseContext.tsx`.
