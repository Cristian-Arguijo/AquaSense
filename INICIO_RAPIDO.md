# Inicio rápido: usar AquaSense completo

Tres piezas: **app móvil** (`mobile/`), **backend FastAPI** (`backend/`) y el **sensor** (ESP32 simulado en `Circuito/` con Wokwi, o real).
La app funciona sola en *modo local* (sensor simulado); el backend solo hace falta para recibir lecturas de un sensor de verdad.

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
