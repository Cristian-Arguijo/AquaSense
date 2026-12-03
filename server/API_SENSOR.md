# Contrato para el ESP32 (solo servidor Express alternativo; el oficial es /backend)

El ESP32 envía su lectura por Wi-Fi (cada ~10 s) al mismo endpoint que usa el simulador:
`POST http://<IP_DE_TU_PC>:4000/api/sensors/readings` · `Content-Type: application/json`

```json
{ "sensor_code": "ESP32-0001", "water_percent": 63.2 }
```

- Obligatorios: `sensor_code` (texto) y `water_percent` (0–100).
- Opcionales: `liters` (si falta se calcula), `created_at` (fecha ISO) y `tank_id` (si no coincide con el del sensor: 409).
- Respuesta `201` con `source: "hardware"`. Errores: `400` datos inválidos, `404` sensor sin vincular.
```bash
curl -X POST http://192.168.1.50:4000/api/sensors/readings \
  -H "Content-Type: application/json" -d '{"sensor_code":"ESP32-0001","water_percent":63.2}'
```

Vínculo como físico (una sola vez; el `id` del tanque sale de `GET /api/tanks/:userId`):

```bash
curl -X POST http://192.168.1.50:4000/api/sensors/link -H "Content-Type: application/json" \
  -d '{"sensor_code":"ESP32-0001","tank_id":"<ID_DEL_TANQUE>","mode":"physical"}'
```
La app consulta la última lectura cada 5 s. PC y ESP32 en la misma red; abre el puerto 4000 en el firewall.
