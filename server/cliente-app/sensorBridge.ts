import { ApiError, Unavailable, request } from './api';

/**
 * Puente único de lecturas del sensor: lo usa el simulador de la app y, desde el lado del
 * hardware, un ESP32 (mismo endpoint). Nunca lanza errores: si el servidor está apagado o
 * rechaza la lectura, la app sigue con su motor local y se reintenta más tarde.
 */
export interface SensorReading {
  id: number;
  sensor_code: string;
  tank_id: string;
  water_percent: number;
  liters: number;
  source: 'simulator' | 'hardware';
  created_at: string;
}

// Tras un fallo de red no se vuelve a intentar durante un rato (no se acumulan peticiones lentas).
const BACKOFF_MS = 30_000;
let pausedUntil = 0;
const paused = () => Date.now() < pausedUntil;

function guard(e: unknown): null {
  if (e instanceof Unavailable) pausedUntil = Date.now() + BACKOFF_MS;
  else if (!(e instanceof ApiError)) throw e;
  return null;
}

/** Registra una lectura en el servidor. Devuelve la lectura guardada o `null` si no se pudo. */
export async function sendSensorReading(input: {
  sensorCode: string;
  tankId: string;
  waterPercent: number;
  liters?: number;
}): Promise<SensorReading | null> {
  if (paused()) return null;
  try {
    return await request<SensorReading>('POST', '/sensors/readings', {
      sensor_code: input.sensorCode,
      tank_id: input.tankId,
      water_percent: input.waterPercent,
      ...(input.liters === undefined ? {} : { liters: input.liters }),
    });
  } catch (e) {
    return guard(e);
  }
}

/** Últimas lecturas del tanque, de la más antigua a la más reciente. `null` = servidor no disponible. */
export async function getLatestTankReadings(tankId: string, limit = 1): Promise<SensorReading[] | null> {
  if (paused()) return null;
  try {
    return await request<SensorReading[]>('GET', `/sensors/readings/${encodeURIComponent(tankId)}?limit=${limit}`);
  } catch (e) {
    return guard(e);
  }
}
