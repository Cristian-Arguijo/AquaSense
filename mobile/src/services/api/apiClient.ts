import { ADMIN_KEY, APP_API_KEY, getApiBaseUrl, hydrateRuntimeApiBaseUrl, isBackendEnabled } from '@/utils/config';

export interface TankLevelDto {
  tankId: string;
  percent: number;
  liters: number;
  distanceCm: number | null;
  serviceState: 'tanque_lleno' | 'agua_llegando' | 'sin_agua';
  lastReadingAt: string | null;
  sensorOnline: boolean;
  unreadAlertsCount?: number;
}

export interface DeviceLinkRequest {
  deviceId: string;
  tankId: string;
  name: string;
  capacityLiters: number;
  usableHeightCm: number;
  lowThresholdPercent: number;
}

export interface TankReadingDto {
  readingId: number;
  deviceId: string;
  distanceCm: number;
  levelCm: number;
  percent: number;
  liters: number;
  createdAt: string;
}

export interface BackendTank {
  tankId: string;
  name: string;
  capacityLiters: number;
  usableHeightCm: number;
  lowThresholdPercent: number;
  deviceId: string | null;
}

export interface DemoSessionDto {
  user: { id: string; name: string; email: string; authMethod: 'google' | 'email' | 'guest' };
  token: string;
  tanks: BackendTank[];
}

export interface BackendAlertDto {
  alertId: number;
  tankId: string;
  type: 'llegada' | 'nivel_bajo' | 'tanque_lleno';
  createdAt: string;
  levelPercent: number;
  liters: number;
  /** texto en español generado por el backend: todos los clientes muestran lo mismo */
  message: string;
  read: boolean;
}

export interface BackendArrivalDto {
  arrivalId: number;
  tankId: string;
  startedAt: string;
  endedAt: string | null;
  startLiters: number;
  endLiters: number | null;
  litersGained: number | null;
  open: boolean;
}

export interface ApiError {
  kind: 'http' | 'network' | 'timeout' | 'configuration';
  status: number | null;
  code: string;
  message: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

interface ErrorPayload {
  code?: string;
  message?: string;
}

function statusMessage(status: number): string {
  if (status === 401) return 'La sesión con el backend no es válida. Vuelve a iniciar sesión.';
  if (status === 403) return 'Este tanque pertenece a otra cuenta.';
  if (status === 404) return 'No se encontró el tanque solicitado.';
  if (status === 409) return 'El dispositivo ya está vinculado a otro tanque.';
  if (status >= 500) return 'El backend no está disponible temporalmente.';
  return 'No se pudo completar la solicitud al backend.';
}

// Token de la sesión del usuario (ver backendSession.ts). Con token la app NO necesita llaves de administrador ni de lectura.
let userToken: string | null = null;
export function setUserToken(token: string | null): void {
  userToken = token;
}

async function request<T>(
  path: string,
  method: 'GET' | 'POST' | 'PATCH',
  keyType: 'app' | 'admin' | 'none',
  body?: unknown,
  timeoutMs = 5000,
): Promise<ApiResult<T>> {
  await hydrateRuntimeApiBaseUrl();
  if (!isBackendEnabled()) {
    return { ok: false, error: { kind: 'configuration', status: null, code: 'BACKEND_DISABLED', message: 'La app está usando el modo local.' } };
  }
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return { ok: false, error: { kind: 'configuration', status: null, code: 'API_URL_MISSING', message: 'Configura la URL del backend en Modo Demostración.' } };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        // preferencia: sesión de usuario; las llaves quedan como respaldo para pruebas con curl o clientes antiguos
        ...(userToken ? { 'x-user-token': userToken } : {}),
        ...(!userToken && keyType === 'app' && APP_API_KEY ? { 'x-app-key': APP_API_KEY } : {}),
        ...(!userToken && keyType === 'admin' && ADMIN_KEY ? { 'x-admin-key': ADMIN_KEY } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const responseText = await response.text();
    let payload: unknown;
    try {
      payload = responseText ? JSON.parse(responseText) : null;
    } catch {
      payload = null;
    }
    if (!response.ok) {
      const errorBody = payload && typeof payload === 'object' ? payload as ErrorPayload : {};
      return {
        ok: false,
        error: {
          kind: 'http', status: response.status, code: errorBody.code ?? `HTTP_${response.status}`,
          message: errorBody.message ?? statusMessage(response.status),
        },
      };
    }
    return { ok: true, data: payload as T };
  } catch {
    const timedOut = controller.signal.aborted;
    return {
      ok: false,
      error: {
        kind: timedOut ? 'timeout' : 'network', status: null,
        code: timedOut ? 'TIMEOUT' : 'NETWORK_ERROR',
        message: timedOut ? 'El backend tardó demasiado en responder.' : 'No hay conexión con el backend.',
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function getTankLevel(tankId: string): Promise<ApiResult<TankLevelDto>> {
  return request<TankLevelDto>(`/api/tanks/${encodeURIComponent(tankId)}/level`, 'GET', 'app');
}

export function linkDevice(payload: DeviceLinkRequest): Promise<ApiResult<{ deviceId: string; tankId: string; message: string }>> {
  return request('/api/devices/link', 'POST', 'admin', payload);
}

export function getTankReadings(
  tankId: string,
  filters: { from?: string; to?: string; limit?: number } = {},
): Promise<ApiResult<TankReadingDto[]>> {
  const query = new URLSearchParams();
  if (filters.from) query.set('from', filters.from);
  if (filters.to) query.set('to', filters.to);
  if (filters.limit !== undefined) query.set('limit', String(filters.limit));
  const queryString = query.toString();
  const suffix = queryString ? `?${queryString}` : '';
  return request<TankReadingDto[]>(`/api/tanks/${encodeURIComponent(tankId)}/readings${suffix}`, 'GET', 'app');
}

/** Abre (o recupera) la sesión del usuario en el backend. Sesión simulada: ver backend/app/routers/auth.py. */
export function startDemoSession(
  payload: { name: string; email: string; authMethod: 'google' | 'email' | 'guest' },
): Promise<ApiResult<DemoSessionDto>> {
  return request<DemoSessionDto>('/api/auth/demo-session', 'POST', 'none', payload, 3500);
}

/* ---------- Alertas y llegadas (el backend las genera al procesar cada lectura) ---------- */

/** `since` (ISO) es inclusivo: el cliente descarta las alertas que ya conoce por id. */
export function getAlerts(tankId: string, filters: { since?: string; unread?: boolean; limit?: number } = {}): Promise<ApiResult<BackendAlertDto[]>> {
  const query = new URLSearchParams();
  if (filters.since) query.set('since', filters.since);
  if (filters.unread) query.set('unread', 'true');
  if (filters.limit !== undefined) query.set('limit', String(filters.limit));
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return request<BackendAlertDto[]>(`/api/tanks/${encodeURIComponent(tankId)}/alerts${suffix}`, 'GET', 'app');
}

export function markAlertRead(tankId: string, alertId: number): Promise<ApiResult<BackendAlertDto>> {
  return request<BackendAlertDto>(`/api/tanks/${encodeURIComponent(tankId)}/alerts/${alertId}/read`, 'POST', 'app', {});
}

export function markAllAlertsRead(tankId: string): Promise<ApiResult<{ updated: number }>> {
  return request<{ updated: number }>(`/api/tanks/${encodeURIComponent(tankId)}/alerts/read-all`, 'POST', 'app', {});
}

export function getArrivals(tankId: string, filters: { from?: string; to?: string; limit?: number } = {}): Promise<ApiResult<BackendArrivalDto[]>> {
  const query = new URLSearchParams();
  if (filters.from) query.set('from', filters.from);
  if (filters.to) query.set('to', filters.to);
  if (filters.limit !== undefined) query.set('limit', String(filters.limit));
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return request<BackendArrivalDto[]>(`/api/tanks/${encodeURIComponent(tankId)}/arrivals${suffix}`, 'GET', 'app');
}

/** Edita el umbral de nivel bajo (5 a 90 %) o el nombre; el detector del backend usa el valor guardado. */
export function patchTank(tankId: string, changes: { lowThresholdPercent?: number; name?: string }): Promise<ApiResult<BackendTank>> {
  return request<BackendTank>(`/api/tanks/${encodeURIComponent(tankId)}`, 'PATCH', 'app', changes);
}
