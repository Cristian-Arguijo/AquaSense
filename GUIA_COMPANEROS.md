# Guía para ponerte al día y ensayar AquaSense

Para quien lleva días sin actualizar el proyecto. Sigue los pasos **en orden**; cada uno dice qué debes ver al terminar. Si algo no coincide, ve a «Si algo falla» (al final) o avisa en el grupo con una captura.

El proyecto tiene tres piezas:
- **App móvil** (`mobile/`): lo que se ve en el celular.
- **Backend** (`backend/`): recibe las lecturas del sensor, calcula el nivel y genera las alertas.
- **Sensor** (`Circuito/`): el ESP32 simulado en Wokwi. Para el ensayo de hoy lo reemplaza un script.

La app **funciona sola** (modo local, sensor simulado). El backend solo hace falta para ensayar con lecturas «reales».

---

## 0. Lo que necesitas instalado
| Programa | Para qué | ¿Ya lo tengo? |
|---|---|---|
| GitHub Desktop (o Git) | bajar el código | `git --version` |
| Node.js **LTS** | correr la app | `node --version` |
| Python 3.11 o más nuevo | correr el backend | `python --version` |
| VS Code | abrir el proyecto | |
| **Expo Go** en tu celular (actualizado) | ver la app | Play Store / App Store |

Tu celular y tu laptop deben estar en la **misma red Wi-Fi**. Si la red es la de la universidad (`UNAH-EVENTOS`) y no conecta, usa el **hotspot de tu celular**: esas redes suelen aislar los equipos.

---

## 1. LO PRIMERO: actualizar tu copia (5 min)

### 1.1 Protege tu trabajo
Abre GitHub Desktop, repositorio **AquaSense**, pestaña **Changes**.
- **Si dice «No local changes»** → pasa al 1.2.
- **Si hay archivos listados** (son cambios tuyos sin guardar): **no sigas todavía**.
  1. Menú **Branch → New branch…** y ponle `respaldo-mi-trabajo`.
  2. Escribe un resumen abajo a la izquierda (ej. «Respaldo antes de actualizar») y pulsa **Commit**.
  3. Listo: tu trabajo queda guardado en esa rama y no se pierde.

### 1.2 Baja lo nuevo
1. Pulsa **Fetch origin** (botón de arriba).
2. En **Current branch** elige **`feature/alertas-backend`** (es la que tiene todo lo del ensayo; cuando se una a `main`, usa `main`).
3. Pulsa **Pull origin** si aparece.

✅ **Debes ver:** en la pestaña *History* el último commit dice «feat: alertas y llegadas del servicio generadas en el backend».

> Con comandos: `git fetch origin` → `git switch feature/alertas-backend` → `git pull`.

---

## 2. Instalar la app (primera vez, tarda unos minutos)
Abre una terminal **PowerShell** dentro de la carpeta del proyecto (en VS Code: Terminal → New Terminal):
```powershell
cd mobile
npm install
```
✅ **Debes ver:** termina sin errores rojos (los avisos amarillos y «vulnerabilities» se ignoran).

Si PowerShell dice que *«la ejecución de scripts está deshabilitada»*:
```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```
y repite.

### Probar la app sola (sin backend)
```powershell
npm start
```
Escanea el QR con **Expo Go** (Android: desde la app Expo Go; iPhone: con la cámara).
✅ **Debes ver:** la pantalla de bienvenida de AquaSense. Pulsa **Continuar sin cuenta** y completa los pasos: llegas al panel con un tanque. Con eso ya sabes que tu instalación funciona.

---

## 3. Levantar el backend (para el ensayo con alertas)
En **otra** terminal PowerShell, desde la raíz del proyecto:
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
(Si `Activate.ps1` está bloqueado, usa el mismo `Set-ExecutionPolicy` de arriba.)

✅ **Debes ver:** `Uvicorn running on http://0.0.0.0:8000`. En el navegador de tu laptop abre `http://localhost:8000/health` → `{"status":"ok","database":"ok"}`.

No cierres esa terminal mientras ensayas. Para pruebas automáticas del backend: `python -m pytest` (deben pasar 57).

---

## 4. Conectar la app con tu backend
1. Averigua la IP de tu laptop: `ipconfig` → en *Adaptador de LAN inalámbrica Wi-Fi* busca **Dirección IPv4** (ej. `192.168.1.50`).
2. Desde la carpeta `mobile`:
   ```powershell
   Copy-Item .env.example .env
   ```
   y en `mobile/.env` deja solo estas dos líneas con **tu** IP (la app ya no necesita llaves):
   ```
   EXPO_PUBLIC_USE_BACKEND=true
   EXPO_PUBLIC_API_URL=http://192.168.1.50:8000
   ```
3. **Prueba de red desde el celular:** abre en su navegador `http://192.168.1.50:8000/health`. Si no abre, es el firewall o la red (ver «Si algo falla»).
4. Reinicia la app: en la terminal de `npm start` pulsa `Ctrl+C` y vuelve a ejecutar `npm start` (o `npx expo start --clear`).

La URL también se puede cambiar **dentro de la app** sin reiniciar: **Simulador IoT → Conexión del backend**.

---

## 5. EL ENSAYO (el recorrido de la demostración)

### 5.1 Vincular el sensor
En la app: **Continuar sin cuenta** → Paso 1 (tanque; en *Alerta mínima y turno* puedes ajustar la **altura útil**: 120 cm está bien) → Paso 2 **Con sensor** → deja el código `AQS-000123` → **Ir a mi panel**.
✅ **Debes ver:** debajo del nombre del tanque «Backend conectado · sensor en línea».

### 5.2 Mandar el recorrido completo
Abre una **tercera** terminal en la raíz del proyecto y deja la app abierta en la pestaña **Alertas**:
```powershell
cd backend
python scripts/simulate_arrival.py --token token-de-prueba --interval 2
```
(`--fast` lo hace en segundos. El script va mostrando cada lectura que envía.)

✅ **Debes ver en la app, mientras el script corre** (unos 1 a 2 minutos):

| Momento | Qué pasa en la app |
|---|---|
| Nivel bajo inicial | Aviso naranja «Nivel bajo: quedan … L» y 1 alerta con punto azul |
| Sube el agua | Aviso «¡Llegó el agua! Tu tanque va en …» y banner «Llegó el agua» en Inicio |
| Llega al 95 % | Aviso «Tu tanque está lleno» y «Turno de agua aprovechado» |
| Consumo | El nivel baja; al cruzar 20 % otro «Nivel bajo» |
| Final | Pestaña **Alertas** con 4 alertas y el **número rojo** en el ícono; **Historial** con la gráfica y la llegada (+litros); Inicio con «Último turno» |

Marca cada alerta como leída (tócala) y prueba **Marcar todas**: el número rojo baja.

### 5.3 Repetir el ensayo
Un sensor solo puede estar en **un** tanque. Para empezar de cero:
1. Para el backend (`Ctrl+C`), **borra `backend/aquasense.db`** y vuelve a arrancarlo.
2. **Cierra la app por completo y ábrela de nuevo** (en Expo Go: sacude el celular → *Reload*). Así abre una sesión nueva con el backend limpio.
3. En la app: **Ajustes → Desvincular sensor** (te devuelve a la configuración del tanque) y repite desde 5.1.

> **Varias personas probando a la vez:** que **cada una use su propio backend** (cada laptop tiene su base de datos). Si comparten un solo backend, el segundo en vincular `AQS-000123` recibe «ya está vinculado a otro tanque». Alternativa: añadir otro sensor en `backend/.env` (`DEVICE_TOKENS=AQS-000123:token-de-prueba,AQS-000124:token-ana`) y usar `AQS-000124` en la app y `--device-id AQS-000124 --token token-ana` en el script.

### 5.4 Con el sensor de Wokwi (cuando toque)
El Wokwi corre en internet y necesita una URL pública hacia tu backend (hay que tener `cloudflared` instalado; ver `backend/README.md`):
```powershell
cd backend
cloudflared tunnel --protocol http2 --url http://localhost:8000
```
Copia la URL `https://xxxx.trycloudflare.com` que imprime, pégala en el firmware de `Circuito/` (ver `Circuito/README.md`) y en la app (**Simulador IoT → Conexión del backend**). Orden: backend → túnel → URL en firmware y app → Wokwi → app.

---

## 6. Si algo falla
| Síntoma | Qué hacer |
|---|---|
| El QR no abre / error de versión | Actualiza **Expo Go** (el proyecto usa Expo SDK 58). Misma red Wi-Fi para celular y laptop. |
| La app no conecta con el backend | Abre `http://TU-IP:8000/health` en el navegador del **celular**. Si no abre: firewall (abajo) o red aislada → usa hotspot. Verifica que arrancaste uvicorn con `--host 0.0.0.0`. |
| Dice «Modo local · backend sin conexión» | La IP cambió o el backend está apagado. Corrige `mobile/.env` o la URL en el Simulador IoT. |
| «La sesión con el backend no es válida» | Borraste la base del backend con la app abierta: cierra la app por completo y ábrela otra vez. |
| «El dispositivo ya está vinculado a otro tanque» (409) | Borra `backend/aquasense.db` y reinicia el backend (ver 5.3). |
| `npm` o `Activate.ps1` bloqueados | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| Errores raros después de actualizar | En `mobile`: `npm install` y luego `npx expo start --clear`. |
| «Cannot find module …» | Te falta `npm install` (hay paquetes nuevos). |
| Pull con conflictos o «cambios locales» | **No borres nada.** Avisa en el grupo con una captura; tu respaldo del paso 1.1 te protege. |
| `python` no se reconoce | Instala Python marcando «Add python.exe to PATH», o usa `py` en lugar de `python`. |

**Firewall de Windows** (PowerShell como administrador):
```powershell
netsh advfirewall firewall add rule name="AquaSense API 8000" dir=in action=allow protocol=TCP localport=8000 profile=any
netsh advfirewall firewall add rule name="Expo Metro 8081" dir=in action=allow protocol=TCP localport=8081 profile=any
```

---

## 7. Para no volver a quedarte atrás
- **Cada día, antes de empezar:** GitHub Desktop → **Fetch origin** → Pull. Si el último commit no es tuyo, bájalo antes de trabajar.
- **Trabaja en tu propia rama** (Branch → New branch, ej. `ana/ajustes-pantalla`), no directo en `main`. Al terminar: Commit → **Push origin** → *Create Pull Request* en GitHub para que otro lo revise.
- Haz commits pequeños y con mensaje claro («Corrige el botón de pipas»).
- Nunca subas archivos `.env`, `*.db` ni la carpeta `node_modules` (ya están ignorados; si los ves en *Changes*, no los marques).
- Más detalle del arranque: `INICIO_RAPIDO.md`. Del backend: `backend/README.md`.
