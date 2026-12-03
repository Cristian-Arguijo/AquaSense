# Guía para ponerte al día y probar AquaSense

Para quien lleva días sin actualizar el proyecto. Sigue los pasos **en orden**; cada uno dice qué debes ver al terminar. Si algo no coincide, mira «Errores que ya nos pasaron» (al final) o avisa en el grupo con una captura.

> Los agentes de IA (Codex, etc.) deben leer primero [`AGENTS.md`](AGENTS.md): resume el arranque correcto.

El proyecto tiene tres piezas:
- **App móvil** (`mobile/`): en el celular se usa el **APK** ya compilado.
- **Backend** (`backend/`): corre en tu laptop; recibe las lecturas, calcula el nivel y genera las alertas.
- **Sensor** (`Circuito/`): el ESP32 simulado en Wokwi. Para una prueba rápida lo reemplaza un script.

---

## 0. Lo que necesitas
| Programa | Para qué | ¿Ya lo tengo? |
|---|---|---|
| GitHub Desktop (o Git) | bajar el código | `git --version` |
| Python 3.11 o más nuevo | correr el backend | `python --version` |
| VS Code + extensiones **PlatformIO IDE** y **Wokwi Simulator** | sensor simulado (solo si usarás Wokwi) | |
| El **APK** de AquaSense en tu celular | ver la app | te lo pasa el equipo |

Celular y laptop deben estar en la **misma red Wi-Fi**. Si la red es la de la universidad y no conecta, usa el **hotspot de tu celular** (esas redes suelen aislar los equipos).

---

## 1. Actualizar tu copia (5 min)
**Protege tu trabajo.** GitHub Desktop → pestaña **Changes**. Si hay archivos listados, haz primero **Branch → New branch…** (`respaldo-mi-trabajo`) y **Commit**. Así no se pierde nada.

**Baja lo nuevo:** **Fetch origin** → rama **`main`** → **Pull origin**.
Con comandos: `git fetch origin` → `git switch main` → `git pull`.

✅ Debes ver el archivo `AGENTS.md` en la raíz del proyecto.

---

## 2. Encender el backend (una terminal que se queda abierta)
Abre VS Code en la carpeta del proyecto → **Terminal → New Terminal**.

**Solo la primera vez** (crea el entorno de Python; si te lo saltas, `Activate.ps1` no existe):
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```
**Cada vez que lo enciendas:**
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
- Si PowerShell dice que los scripts están bloqueados: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` y repite.
- No cierres esa terminal mientras pruebas. No abras un segundo `uvicorn`.

✅ Debes ver `Uvicorn running on http://0.0.0.0:8000`. En el navegador de tu laptop: `http://localhost:8000/health` → `{"status":"ok","database":"ok"}`.

---

## 3. Averiguar la IP de tu laptop
En otra terminal: `ipconfig`. Busca **Adaptador de LAN inalámbrica Wi-Fi → Dirección IPv4** (ej. `192.168.0.6`).

⚠️ Si tienes VirtualBox, WSL u otros, verás más de una IPv4 (ej. `192.168.56.1`). **Usa la del Wi-Fi.** La otra no la alcanza el celular.

**Prueba desde el celular:** abre en su navegador `http://TU-IP:8000/health`. Debe mostrar `{"status":"ok"...}`.
Si no abre: es el firewall (mira «Firewall» abajo) o la red aísla los equipos (usa el hotspot del celular, y vuelve a mirar tu IP).

---

## 4. Configurar la app (APK)
1. Instala el APK y ábrelo → **Continuar sin cuenta**.
2. Entra a **Simulador IoT → Conexión del backend**, escribe `http://TU-IP:8000` (con `http://`, sin `/` al final) y pulsa **Guardar URL**. En el APK nuevo aparece «backend conectado ✓»; en el antiguo no se muestra nada, pero sí guarda.
3. **Cierra la app por completo** y ábrela otra vez.
4. Crea el tanque: Paso 1 (nombre y capacidad) → Paso 2 elige **«Con sensor»** → deja `AQS-000123` → **Vincular** → **Ir a mi panel**.

> ⚠️ **El error más común:** elegir «Sin sensor» o quedarte con un tanque simulado. Un tanque simulado **nunca** habla con el backend, aunque guardes la URL.

✅ Debajo del nombre del tanque, en Inicio, debe decir **«Backend conectado · sensor en línea»** (o «sensor sin señal» si todavía no llegan lecturas).

| En Inicio dice | Significa |
|---|---|
| «Modo local · simulación activa» | Tanque simulado: bórralo y créalo «Con sensor». |
| «Modo local · backend sin conexión» | La app no alcanza el backend: revisa la URL. |
| «Backend conectado · sensor sin señal» | Vinculado, aún sin lecturas: lanza el paso 5. |
| «Backend conectado · sensor en línea» | Todo bien. |

Para empezar limpio: Ajustes del teléfono → Apps → AquaSense → Almacenamiento → **Borrar datos**.

Verás en la terminal de `uvicorn` líneas `POST /api/tanks/link` desde la IP del celular. Si solo ves `GET /health`, la app no está llegando al backend.

---

## 5. Mandar lecturas (elige UNA opción; no las uses a la vez)

### Opción A: script (la más rápida, sin Wokwi)
Deja la app abierta en **Alertas**, en primer plano. En otra terminal:
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python scripts/simulate_arrival.py --token token-de-prueba --interval 2
```
✅ En 1 a 2 minutos: avisos en pantalla, **4 alertas** (nivel bajo → llegó el agua → tanque lleno → nivel bajo), el **número rojo** en la pestaña, y en **Historial** la gráfica y la llegada con sus litros. (`--fast` lo acorta a segundos.)

### Opción B: sensor de Wokwi (ESP32 simulado)
**No necesitas túnel ni cuenta.** La extensión de Wokwi deja que el ESP32 llegue a tu laptop con el nombre `host.wokwi.internal`.

1. Crea la configuración (se ignora en Git):
   ```powershell
   Copy-Item .\Circuito\src\config.example.h .\Circuito\src\config.h
   ```
   Ya trae `http://host.wokwi.internal:8000`, `AQS-000123` y `token-de-prueba`. No hay que editar nada.
2. Compila (la primera vez tarda varios minutos):
   ```powershell
   cd Circuito
   pio run
   ```
   ✅ Debe terminar en `SUCCESS`. Si `pio` no se reconoce: `& "$env:USERPROFILE\.platformio\penv\Scripts\pio.exe" run`.
3. Abre la carpeta `Circuito/` en VS Code → **F1** → **Wokwi: Start Simulator** (acepta la licencia gratuita si la pide). Deja visible la pestaña del simulador; si se pausa, pulsa play.
4. Haz clic en el sensor azul **HC-SR04** y cambia la distancia: **120 cm** = vacío, **60 cm** = mitad, **6 cm o menos** = lleno.

✅ En **Wokwi Terminal** (panel de abajo) debe salir cada pocos segundos:
```
[AQS-000123] distancia=60.0 cm local=50% envío=201
```
(`201` = lectura guardada). El celular debe pasar a «sensor en línea» y seguir el nivel.

Para provocar alertas: 110 cm (nivel bajo) → bajar poco a poco 90, 70, 50, 30 (llegó el agua) → 5 cm (tanque lleno) → 110 cm otra vez (nivel bajo). Espera ~10 s entre cambios.

| Serial dice | Causa |
|---|---|
| `envío=-4` (solo el primero) | Aún sin Wi-Fi; es normal. |
| `envío=-1` | No llega al backend: backend apagado, firewall del puerto 8000, o `config.h` mal. |
| `Error 404` | El dispositivo no está vinculado: haz el paso 4.4. |
| `Error 401` | `DEVICE_TOKEN` no coincide con `DEVICE_TOKENS` de `backend/.env`. |
| `sin eco` / `fuera de rango` | Distancia fuera de 2 a 400 cm. |

Si cambias `config.h`: `pio run` otra vez y reinicia Wokwi.

---

## 6. Repetir la prueba desde cero
Un sensor solo puede estar en **un** tanque.
1. Para el backend (`Ctrl+C`), **borra `backend/aquasense.db`** y vuelve a arrancarlo.
2. En la app: borra los datos de la app (o **Ajustes → Desvincular sensor**) y repite desde el paso 4.

> **Varias personas probando a la vez:** que **cada una use su propio backend** (cada laptop tiene su base de datos). Si comparten uno, el segundo en vincular `AQS-000123` recibe «ya está vinculado a otro tanque». Alternativa: añadir otro sensor en `backend/.env` (`DEVICE_TOKENS=AQS-000123:token-de-prueba,AQS-000124:token-ana`) y usar `AQS-000124` en la app, con `--device-id AQS-000124 --token token-ana` en el script.

---

## 7. Errores que ya nos pasaron
| Síntoma | Qué hacer |
|---|---|
| `Activate.ps1` «no se reconoce» | No existe el `.venv`: haz la parte «primera vez» del paso 2. |
| El celular no abre `http://TU-IP:8000/health` | Usaste la IP de un adaptador virtual, falta `--host 0.0.0.0`, la red aísla los equipos (hotspot) o es el firewall. |
| «Modo local · simulación activa» | El tanque es simulado: bórralo y créalo con **«Con sensor»**. |
| «Modo local · backend sin conexión» | La URL de la app está mal o el backend está apagado; el log de `uvicorn` solo muestra `/health`. |
| `Guardar URL` «no hace nada» | En el APK antiguo no se ve el aviso, pero sí guarda. Cierra la app y reábrela, y mira si Inicio cambia. |
| «El dispositivo ya está vinculado a otro tanque» (409) | Borra `backend/aquasense.db` y reinicia el backend (paso 6). |
| El script da `DEVICE_NOT_LINKED` | El tanque no está vinculado en el backend: repite el paso 4.4. |
| «La sesión con el backend no es válida» | Borraste la base con la app abierta: cierra la app y ábrela. |
| Wokwi `envío=-1` | Backend apagado o firewall. No uses `cloudflared`: falló con Wokwi (límite `429` y error de cifrado). |
| Wokwi no escribe nada nuevo | El simulador está pausado: deja visible su pestaña y pulsa play. |
| Pull con conflictos o «cambios locales» | **No borres nada.** Avisa en el grupo con una captura; tu respaldo del paso 1 te protege. |

**Firewall de Windows** (PowerShell como administrador):
```powershell
netsh advfirewall firewall add rule name="AquaSense API 8000" dir=in action=allow protocol=TCP localport=8000 profile=any
```

---

## 8. Para no volver a quedarte atrás
- **Cada día, antes de empezar:** GitHub Desktop → **Fetch origin** → Pull.
- **Trabaja en tu propia rama** (Branch → New branch, ej. `ana/ajustes-pantalla`), no directo en `main`. Al terminar: Commit → **Push origin** → *Create Pull Request*.
- Commits pequeños y con mensaje claro.
- Nunca subas `.env`, `Circuito/src/config.h`, `*.db`, `.venv` ni `node_modules` (ya están ignorados; si los ves en *Changes*, no los marques).
- Más detalle: `AGENTS.md`, `INICIO_RAPIDO.md`, `backend/README.md`, `Circuito/README.md`.
