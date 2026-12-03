import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@/types/auth';
import { setUserToken, startDemoSession, type ApiResult, type BackendTank } from './apiClient';
import { hydrateRuntimeApiBaseUrl, isBackendEnabled } from '@/utils/config';

/**
 * Sesión del usuario con el backend.
 * La app abre sesión con su nombre y correo (simulado: sin contraseña) y recibe un token; con ese token
 * vincula dispositivos y consulta SUS tanques, así que ya no lleva llaves de administrador dentro del APK.
 * Para pasar a un inicio de sesión real solo hay que cambiar `startDemoSession` y este archivo.
 */
const INSTALL_ID_KEY = 'aquasense_install_id_v1';

export type BackendSessionUser = Pick<User, 'id' | 'name' | 'contact'> & { provider?: User['provider'] };

interface Active {
  userId: string;
  tanks: BackendTank[];
}

let active: Active | null = null;
let pending: { userId: string; promise: Promise<ApiResult<{ tanks: BackendTank[] }>> } | null = null;

/** Identificador estable de esta instalación: el invitado de cada celular es una persona distinta en el backend. */
async function getInstallId(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(INSTALL_ID_KEY);
    if (saved) return saved;
  } catch {
    // sin almacenamiento: se usa un id temporal
  }
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  await AsyncStorage.setItem(INSTALL_ID_KEY, id).catch(() => {});
  return id;
}

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

async function emailFor(user: BackendSessionUser): Promise<string> {
  if (user.provider === 'guest') return `invitado-${await getInstallId()}@invitado.local`;
  if (isEmail(user.contact)) return user.contact.trim().toLowerCase();
  return `${user.contact.replace(/\D/g, '') || 'sin-contacto'}@telefono.local`; // cuentas con teléfono
}

/** Abre la sesión (una sola vez por usuario; las llamadas simultáneas comparten la misma petición). */
export async function ensureBackendSession(user: BackendSessionUser): Promise<ApiResult<{ tanks: BackendTank[] }>> {
  await hydrateRuntimeApiBaseUrl();
  if (!isBackendEnabled()) {
    return { ok: false, error: { kind: 'configuration', status: null, code: 'BACKEND_DISABLED', message: 'La app está usando el modo local.' } };
  }
  if (active?.userId === user.id) return { ok: true, data: { tanks: active.tanks } };
  if (pending?.userId === user.id) return pending.promise;

  setUserToken(null); // otro usuario: no se reutiliza el token anterior
  const promise = (async (): Promise<ApiResult<{ tanks: BackendTank[] }>> => {
    const authMethod = user.provider === 'google' ? 'google' : user.provider === 'guest' ? 'guest' : 'email';
    const result = await startDemoSession({ name: user.name || 'Usuario AquaSense', email: await emailFor(user), authMethod });
    if (!result.ok) return result;
    setUserToken(result.data.token);
    active = { userId: user.id, tanks: result.data.tanks };
    return { ok: true, data: { tanks: result.data.tanks } };
  })();
  pending = { userId: user.id, promise };
  try {
    return await promise;
  } finally {
    if (pending?.promise === promise) pending = null;
  }
}

/** Cierra la sesión del backend (al cerrar sesión en la app). */
export function clearBackendSession(): void {
  active = null;
  pending = null;
  setUserToken(null);
}
