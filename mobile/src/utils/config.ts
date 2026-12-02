import AsyncStorage from '@react-native-async-storage/async-storage';

export const SENSOR_PURCHASE_URL = 'https://wa.me/50400000000?text=Quiero%20comprar%20un%20kit%20AquaSense';

const RUNTIME_API_URL_KEY = 'aquasense_runtime_api_url_v1';
const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim() ?? '';
const useBackendFlag = process.env.EXPO_PUBLIC_USE_BACKEND?.trim().toLowerCase();
const explicitlyDisabled = useBackendFlag === 'false' || useBackendFlag === '0';
const explicitlyEnabled = useBackendFlag === 'true' || useBackendFlag === '1';

let runtimeApiBaseUrl = configuredUrl;
let hydratedRuntimeUrl = false;
let hydratePromise: Promise<void> | null = null;

/** Estado inicial de backend según las variables de entorno. */
export const USE_BACKEND = explicitlyDisabled ? false : explicitlyEnabled || Boolean(configuredUrl);
export const APP_API_KEY = process.env.EXPO_PUBLIC_APP_API_KEY?.trim() ?? '';
export const ADMIN_KEY = process.env.EXPO_PUBLIC_ADMIN_KEY?.trim() ?? '';

export function isBackendEnabled(): boolean {
  return !explicitlyDisabled && (explicitlyEnabled || Boolean(runtimeApiBaseUrl));
}

export function getApiBaseUrl(): string {
  return runtimeApiBaseUrl.replace(/\/+$/, '');
}

export async function hydrateRuntimeApiBaseUrl(): Promise<void> {
  if (hydratedRuntimeUrl) return;
  if (!hydratePromise) {
    hydratePromise = AsyncStorage.getItem(RUNTIME_API_URL_KEY)
      .then((savedUrl) => {
        if (savedUrl) runtimeApiBaseUrl = savedUrl;
        hydratedRuntimeUrl = true;
      })
      .catch(() => {
        hydratedRuntimeUrl = true;
      });
  }
  await hydratePromise;
}

export async function setRuntimeApiBaseUrl(url: string): Promise<void> {
  const normalized = url.trim().replace(/\/+$/, '');
  if (normalized && !/^https?:\/\/[^/\s]+$/i.test(normalized)) {
    throw new Error('Ingresa una URL completa, por ejemplo https://xxxx.trycloudflare.com.');
  }
  await hydrateRuntimeApiBaseUrl();
  runtimeApiBaseUrl = normalized || configuredUrl;
  hydratedRuntimeUrl = true;
  if (normalized) await AsyncStorage.setItem(RUNTIME_API_URL_KEY, normalized);
  else await AsyncStorage.removeItem(RUNTIME_API_URL_KEY);
}
