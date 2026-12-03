import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

/* ---------- Tipos (reflejan las tablas de /server) ---------- */
export type AuthMethod = 'google' | 'email' | 'guest';
export type SourceType = 'red_municipal' | 'bomba_automatica' | 'turno_programado';
export type MeasurementMode = 'sensor' | 'manual';
export type SensorMode = 'simulated' | 'physical';

export interface ApiUser { id: string; name: string; email: string; auth_method: AuthMethod; created_at: string }
export interface ApiTank {
  id: string; user_id: string; name: string; capacity_liters: number; current_percent: number;
  low_alert_threshold: number; source_type: SourceType; turn_schedule: string;
  measurement_mode: MeasurementMode; created_at: string;
  /** sensor vinculado (null si no tiene) */
  sensor_code: string | null; sensor_mode: SensorMode | null;
}
export interface ApiSensor { id: string; sensor_code: string; tank_id: string; mode: SensorMode; status: string; last_seen_at: string | null }

export interface CreateTankInput {
  userId: string; name: string; capacityLiters: number; currentPercent: number; lowAlertThreshold: number;
  sourceType: SourceType; turnSchedule: string; measurementMode: MeasurementMode;
}

/** Error devuelto por el servidor (400, 404, 409…) con un mensaje legible. */
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); this.name = 'ApiError'; }
}
/** El servidor no respondió (apagado, otra red…): activa el respaldo local. */
export class Unavailable extends Error {}

/* ---------- Dirección del servidor ---------- */
export function apiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  if (Platform.OS === 'web') return `http://${typeof location !== 'undefined' ? location.hostname : 'localhost'}:4000`;
  const host = Constants.expoConfig?.hostUri?.split(':')[0]; // IP de tu PC en Expo Go
  if (host) return `http://${host}:4000`;
  return Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000';
}

export async function request<T>(method: 'GET' | 'POST' | 'PATCH', path: string, body?: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  let res: Response;
  try {
    res = await fetch(`${apiBaseUrl()}/api${path}`, {
      method,
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new Unavailable();
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error ?? 'Error del servidor.');
  return data as T;
}

/* ---------- Respaldo local (cuando el servidor no está encendido) ---------- */
const FALLBACK_KEY = 'aquasense_api_fallback_v1';
interface Fallback { users: Record<string, ApiUser>; tanks: Record<string, ApiTank[]>; sensors: Record<string, string> }
const emptyFallback = (): Fallback => ({ users: {}, tanks: {}, sensors: {} });

async function loadFallback(): Promise<Fallback> {
  try {
    const raw = await AsyncStorage.getItem(FALLBACK_KEY);
    return raw ? { ...emptyFallback(), ...(JSON.parse(raw) as Fallback) } : emptyFallback();
  } catch { return emptyFallback(); }
}
const saveFallback = (f: Fallback) => AsyncStorage.setItem(FALLBACK_KEY, JSON.stringify(f)).catch(() => {});
const localId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** El servidor responde: usuario y tanques reales de SQLite. `offline` = se usó el respaldo local. */
export interface SessionResult { user: ApiUser; tanks: ApiTank[]; offline: boolean }

/* ---------- API ---------- */
export async function startDemoSession(input: { name: string; email: string; authMethod: AuthMethod }): Promise<SessionResult> {
  try {
    const data = await request<{ user: ApiUser; tanks: ApiTank[] }>('POST', '/auth/demo-session', {
      name: input.name, email: input.email, auth_method: input.authMethod,
    });
    return { ...data, offline: false };
  } catch (e) {
    if (!(e instanceof Unavailable)) throw e;
    const f = await loadFallback();
    const key = input.authMethod === 'guest' ? 'invitado@local' : input.email.trim().toLowerCase();
    f.users[key] ??= { id: localId('local-user'), name: input.name, email: key, auth_method: input.authMethod, created_at: new Date().toISOString() };
    await saveFallback(f);
    return { user: f.users[key], tanks: f.tanks[f.users[key].id] ?? [], offline: true };
  }
}

export async function getTanks(userId: string): Promise<ApiTank[]> {
  try {
    return await request<ApiTank[]>('GET', `/tanks/${encodeURIComponent(userId)}`);
  } catch (e) {
    if (!(e instanceof Unavailable)) throw e;
    return (await loadFallback()).tanks[userId] ?? [];
  }
}

export async function createTank(input: CreateTankInput): Promise<ApiTank> {
  const payload = {
    user_id: input.userId, name: input.name, capacity_liters: input.capacityLiters, current_percent: input.currentPercent,
    low_alert_threshold: input.lowAlertThreshold, source_type: input.sourceType, turn_schedule: input.turnSchedule,
    measurement_mode: input.measurementMode,
  };
  try {
    return await request<ApiTank>('POST', '/tanks', payload);
  } catch (e) {
    if (!(e instanceof Unavailable)) throw e;
    const f = await loadFallback();
    const tank: ApiTank = { ...payload, id: localId('local-tank'), created_at: new Date().toISOString(), sensor_code: null, sensor_mode: null };
    f.tanks[input.userId] = [...(f.tanks[input.userId] ?? []), tank];
    await saveFallback(f);
    return tank;
  }
}

/** Vincula un sensor a un tanque (simulado por defecto). Lanza ApiError 409 si el código ya está en otro tanque. */
export async function linkSensor(input: { sensorCode: string; tankId: string; mode?: 'simulated' | 'physical' }): Promise<ApiSensor> {
  try {
    return await request<ApiSensor>('POST', '/sensors/link', { sensor_code: input.sensorCode, tank_id: input.tankId, mode: input.mode ?? 'simulated' });
  } catch (e) {
    if (!(e instanceof Unavailable)) throw e;
    const f = await loadFallback();
    const code = input.sensorCode.trim();
    if (f.sensors[code] && f.sensors[code] !== input.tankId) throw new ApiError(409, 'Ese sensor ya está vinculado a otro tanque.');
    f.sensors[code] = input.tankId;
    for (const list of Object.values(f.tanks)) {
      for (const t of list) if (t.id === input.tankId) { t.sensor_code = code; t.sensor_mode = input.mode ?? 'simulated'; }
    }
    await saveFallback(f);
    return { id: localId('local-sensor'), sensor_code: code, tank_id: input.tankId, mode: input.mode ?? 'simulated', status: 'linked', last_seen_at: null };
  }
}

/** Cambia la modalidad de medición del tanque (p. ej. a 'manual' si el sensor no se pudo vincular). */
export async function setTankMode(tankId: string, measurementMode: MeasurementMode): Promise<void> {
  try {
    await request('PATCH', `/tanks/${encodeURIComponent(tankId)}/mode`, { measurement_mode: measurementMode });
  } catch (e) {
    if (!(e instanceof Unavailable)) throw e;
    const f = await loadFallback();
    for (const list of Object.values(f.tanks)) for (const t of list) if (t.id === tankId) t.measurement_mode = measurementMode;
    await saveFallback(f);
  }
}
