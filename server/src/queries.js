/**
 * Un tanque con su sensor (si lo tiene). El LEFT JOIN toma solo el último sensor vinculado,
 * así un tanque nunca aparece duplicado.
 */
export const TANK_WITH_SENSOR = `
  SELECT t.*, s.sensor_code, s.mode AS sensor_mode
  FROM tanks t
  LEFT JOIN sensors s ON s.id = (SELECT id FROM sensors WHERE tank_id = t.id ORDER BY rowid DESC LIMIT 1)`;
