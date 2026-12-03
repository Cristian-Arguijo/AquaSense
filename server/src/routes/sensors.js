import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { HttpError, bad, isNum, isText, notFound, oneOf } from '../http.js';

const CODE = /^[A-Za-z0-9][A-Za-z0-9_-]{3,39}$/;

export function sensorRoutes(db) {
  const r = Router();
  const tank = db.prepare('SELECT * FROM tanks WHERE id = ?');
  const sensorByCode = db.prepare('SELECT * FROM sensors WHERE sensor_code = ?');
  const insertSensor = db.prepare('INSERT INTO sensors (id, sensor_code, tank_id, mode) VALUES (?, ?, ?, ?)');
  const setMode = db.prepare('UPDATE sensors SET mode = ? WHERE id = ?');
  const touchSensor = db.prepare("UPDATE sensors SET status = 'online', last_seen_at = ? WHERE id = ?");
  const setTankLevel = db.prepare('UPDATE tanks SET current_percent = ? WHERE id = ?');
  const insertReading = db.prepare(
    'INSERT INTO sensor_readings (sensor_code, tank_id, water_percent, liters, source, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const getReading = db.prepare('SELECT * FROM sensor_readings WHERE id = ?');
  const recent = db.prepare(
    'SELECT * FROM (SELECT * FROM sensor_readings WHERE tank_id = ? ORDER BY created_at DESC, id DESC LIMIT ?) ORDER BY created_at, id'
  );

  /** Vincula un sensor a un tanque (simulado por defecto). Repetir la llamada es seguro. */
  r.post('/link', (req, res) => {
    const { sensor_code, tank_id, mode = 'simulated' } = req.body ?? {};
    if (!isText(sensor_code, 40) || !CODE.test(sensor_code.trim())) throw bad('sensor_code no es válido (4 a 40 letras, números, - o _).');
    if (!oneOf(mode, ['simulated', 'physical'])) throw bad("mode debe ser 'simulated' o 'physical'.");
    if (!tank.get(tank_id)) throw notFound('Tanque no encontrado.');

    const code = sensor_code.trim();
    const existing = sensorByCode.get(code);
    if (existing && existing.tank_id !== tank_id) throw new HttpError(409, 'Ese sensor ya está vinculado a otro tanque.');
    if (existing) setMode.run(mode, existing.id);
    else insertSensor.run(randomUUID(), code, tank_id, mode);
    res.status(existing ? 200 : 201).json(sensorByCode.get(code));
  });

  /**
   * Endpoint único de lecturas: lo usa el simulador hoy y un ESP32 mañana.
   * `source` sale del modo del sensor (simulated → simulator, physical → hardware).
   */
  r.post('/readings', (req, res) => {
    const { sensor_code, tank_id, water_percent, liters, created_at } = req.body ?? {};
    const sensor = isText(sensor_code, 40) ? sensorByCode.get(sensor_code.trim()) : undefined;
    if (!sensor) throw notFound('Sensor no vinculado. Vincúlalo primero con POST /api/sensors/link.');
    // tank_id es opcional; si viene, debe coincidir con el tanque del sensor
    if (tank_id !== undefined && tank_id !== sensor.tank_id) throw new HttpError(409, 'El sensor pertenece a otro tanque.');
    if (!isNum(water_percent, 0, 100)) throw bad('water_percent debe estar entre 0 y 100.');
    const t = tank.get(sensor.tank_id);
    const l = liters === undefined ? (water_percent / 100) * t.capacity_liters : liters;
    if (!isNum(l, 0, 10_000_000)) throw bad('liters no es válido.');
    let when = new Date();
    if (created_at !== undefined) {
      when = new Date(created_at);
      if (Number.isNaN(when.getTime())) throw bad('created_at debe ser una fecha ISO válida.');
    }

    const source = sensor.mode === 'physical' ? 'hardware' : 'simulator';
    const iso = when.toISOString();
    const save = db.transaction(() => {
      const { lastInsertRowid } = insertReading.run(sensor.sensor_code, sensor.tank_id, water_percent, Math.round(l * 10) / 10, source, iso);
      touchSensor.run(iso, sensor.id);
      setTankLevel.run(water_percent, sensor.tank_id);
      return getReading.get(lastInsertRowid);
    });
    res.status(201).json(save());
  });

  r.get('/readings/:tankId', (req, res) => {
    if (!tank.get(req.params.tankId)) throw notFound('Tanque no encontrado.');
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 1000);
    res.json(recent.all(req.params.tankId, limit));
  });

  return r;
}
