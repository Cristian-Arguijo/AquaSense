import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { bad, isNum, isText, notFound, oneOf } from '../http.js';
import { TANK_WITH_SENSOR } from '../queries.js';

export function tankRoutes(db) {
  const r = Router();
  const user = db.prepare('SELECT id FROM users WHERE id = ?');
  const list = db.prepare(`${TANK_WITH_SENSOR} WHERE t.user_id = ? ORDER BY t.created_at`);
  const get = db.prepare(`${TANK_WITH_SENSOR} WHERE t.id = ?`);
  const setMode = db.prepare('UPDATE tanks SET measurement_mode = ? WHERE id = ?');
  const insert = db.prepare(`INSERT INTO tanks
    (id, user_id, name, capacity_liters, current_percent, low_alert_threshold, source_type, turn_schedule, measurement_mode)
    VALUES (@id, @user_id, @name, @capacity_liters, @current_percent, @low_alert_threshold, @source_type, @turn_schedule, @measurement_mode)`);

  r.get('/:userId', (req, res) => {
    if (!user.get(req.params.userId)) throw notFound('Usuario no encontrado.');
    res.json(list.all(req.params.userId));
  });

  r.post('/', (req, res) => {
    const b = req.body ?? {};
    if (!user.get(b.user_id)) throw notFound('Usuario no encontrado.');
    if (!isText(b.name)) throw bad('name es obligatorio.');
    if (!isNum(b.capacity_liters, 100, 1_000_000)) throw bad('capacity_liters debe ser un número de 100 o más.');
    if (!isNum(b.current_percent, 0, 100)) throw bad('current_percent debe estar entre 0 y 100.');
    const threshold = b.low_alert_threshold ?? 20;
    if (!isNum(threshold, 0, 100)) throw bad('low_alert_threshold debe estar entre 0 y 100.');
    if (!oneOf(b.source_type, ['red_municipal', 'bomba_automatica', 'turno_programado'])) throw bad('source_type no es válido.');
    if (!oneOf(b.measurement_mode, ['sensor', 'manual'])) throw bad("measurement_mode debe ser 'sensor' o 'manual'.");

    const id = randomUUID();
    insert.run({
      id,
      user_id: b.user_id,
      name: b.name.trim(),
      capacity_liters: Math.round(b.capacity_liters),
      current_percent: b.current_percent,
      low_alert_threshold: Math.round(threshold),
      source_type: b.source_type,
      turn_schedule: typeof b.turn_schedule === 'string' ? b.turn_schedule.trim() : '',
      measurement_mode: b.measurement_mode,
    });
    res.status(201).json(get.get(id));
  });

  /** Cambia la modalidad de medición (p. ej. a 'manual' tras un 409 al vincular el sensor). */
  r.patch('/:tankId/mode', (req, res) => {
    if (!get.get(req.params.tankId)) throw notFound('Tanque no encontrado.');
    const mode = req.body?.measurement_mode;
    if (!oneOf(mode, ['sensor', 'manual'])) throw bad("measurement_mode debe ser 'sensor' o 'manual'.");
    setMode.run(mode, req.params.tankId);
    res.json(get.get(req.params.tankId));
  });

  return r;
}
