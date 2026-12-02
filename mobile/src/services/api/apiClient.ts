import { ADMIN_KEY, APP_API_KEY, getApiBaseUrl, hydrateRuntimeApiBaseUrl, isBackendEnabled } from '@/utils/config';

export interface TankLevelDto {
  tankId: string;
  percent: number;
  liters: number;
  distanceCm: number | null;
  serviceState: 'tanque_lleno' | 'agua_llegando' | 'sin_agua';
  lastReadingAt: string | null;
  sensorOnline: boolean;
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
  if (status === 401 || status === 403) return 'La app no está autorizada para consultar el backend.';
  if (status === 404) return 'No se encontró el tanque solicitado.';
  if (status === 409) return 'El dispositivo ya está vinculado a otro tanque.';
  if (status >= 500) return 'El backend no está disponible temporalmente.';
  return 'No se pudo completar la solicitud al backend.';
}

async function request<T>(path: string, method: 'GET' | 'POST', keyType: 'app' | 'admin', body?: unknown): Promise<ApiResult<T>> {
  await hydrateRuntimeApiBaseUrl();
  if (!isBackendEnabled()) {
    return { ok: false, error: { kind: 'configuration', status: null, code: 'BACKEND_DISABLED', message: 'La app está usando el modo local.' } };
  }
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return { ok: false, error: { kind: 'configuration', status: null, code: 'API_URL_MISSING', message: 'Configura la URL del backend en Modo Demostración.' } };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        [keyType === 'app' ? 'x-app-key' : 'x-admin-key']: keyType === 'app' ? APP_API_KEY : ADMIN_KEY,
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
