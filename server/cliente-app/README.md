# Capa de la app para el servidor Express (en desuso)

Archivos que la app móvil usó para hablar con `server/` y que ya **no están conectados**:

- `api.ts`: cliente con respaldo local si el servidor está apagado (sesión, tanques, vínculo de sensor).
- `BackendContext.tsx`: abre la sesión en el servidor por cada usuario y trae sus tanques.
- `sensorBridge.ts`: envía las lecturas del simulador y consulta las del hardware.

La app usa ahora el backend FastAPI (`/backend`) con `mobile/src/services/api/apiClient.ts`.
Si algún día se retoma este servidor, se copian de vuelta a `mobile/src/` (rutas `@/services` y `@/context`).
