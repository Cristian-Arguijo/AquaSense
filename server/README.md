# AquaSense server (alternativa Express)

> **Alternativa, no es el backend oficial.** El backend del proyecto es el **FastAPI** de `/backend` (lo usan la app y el firmware de `/Circuito`).
> Este servidor Express + SQLite se conserva como referencia: añade usuarios por cuenta, varios tanques por usuario y lecturas de sensor.
> La capa de la app que lo consumía (sesión, respaldo local y puente de lecturas) está en `server/cliente-app/` y **no se usa** en la app actual.

Backend local de Copanbyte AquaSense: **Express + SQLite** (`better-sqlite3`), sin servicios externos.

```bash
cd server
npm install
npm run dev     # http://localhost:4000/api/health  (PORT=4010 para cambiar el puerto)
npm test        # prueba el flujo completo con una BD en memoria
```

La BD se crea sola en `server/data/aquasense.db` (ignorada por git). Para empezar de cero, borra ese archivo.

## Endpoints

| Método | Ruta | Cuerpo / notas |
|---|---|---|
| POST | `/api/auth/demo-session` | `{ name, email, auth_method: 'google'\|'email'\|'guest' }` → `{ user, tanks }`. Sesión **simulada**: sin OAuth ni contraseñas. El `email` se usa como llave (el invitado comparte un usuario local). |
| GET | `/api/tanks/:userId` | Lista los tanques del usuario. |
| POST | `/api/tanks` | `{ user_id, name, capacity_liters, current_percent, low_alert_threshold?, source_type, turn_schedule?, measurement_mode }` |
| POST | `/api/sensors/link` | `{ sensor_code, tank_id, mode?: 'simulated'\|'physical' }` (por defecto `simulated`). Repetir la llamada es seguro; 409 si el sensor ya está en otro tanque. |
| POST | `/api/sensors/readings` | `{ sensor_code, water_percent, liters?, created_at? }`. Mismo endpoint para el simulador y para un ESP32: `source` sale del modo del sensor (`simulated` → `simulator`, `physical` → `hardware`). Actualiza `current_percent` del tanque. |
| GET | `/api/sensors/readings/:tankId?limit=100` | Últimas lecturas (máx. 1000), de la más antigua a la más reciente. |

Errores: JSON `{ "error": "..." }` con 400, 404 o 409.

### Ejemplo desde un ESP32 (futuro)

```
POST http://<IP-del-servidor>:4000/api/sensors/readings
Content-Type: application/json

{ "sensor_code": "ESP32-0001", "water_percent": 63.2 }
```

Antes hay que vincularlo con `mode: "physical"`.

## Pendiente antes de producción

- La sesión no tiene token: quien conozca un `user_id` puede leer sus tanques.
- Falta una clave por sensor (p. ej. cabecera `x-api-key`) para aceptar lecturas del hardware.
- El README raíz menciona **FastAPI** como backend previsto; estos endpoints son independientes del lenguaje y se pueden portar tal cual.

## Conectar la app (Expo)

1. Terminal 1: `cd server && npm run dev` (puerto 4000).
2. Terminal 2: `cd mobile && npm start` (o `npm run web`).

La app deduce la dirección del servidor sola (web: `http://<host>:4000`; teléfono: la IP de tu PC que usa Expo). El teléfono y la PC deben estar en la misma red WiFi y el firewall de Windows debe permitir el puerto 4000. Para otra dirección, define `EXPO_PUBLIC_API_URL` (ver `mobile/.env.example`).

Si el servidor está apagado, la app funciona con un respaldo local (`mobile/src/services/api.ts`); esos datos **no** se suben al servidor cuando lo enciendes después.
