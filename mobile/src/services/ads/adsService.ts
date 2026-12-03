import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Ad, AdEventType, AdPlacement, AdSelection } from '@/types/ad';
import { SEED_ADS } from './seedAds';

/**
 * Contrato de la publicidad. Hoy usa datos locales de ejemplo; conectar el backend es cambiar la implementación.
 * Ningún método recibe ni guarda datos del usuario: solo espacio, zona, anuncio y motivo.
 */
export interface AdsService {
  listForPlacement(selection: AdSelection): Promise<Ad[]>;
  getById(id: string, zone: string): Promise<Ad | null>;
  /** Contador agregado por anuncio, espacio y día (sin identificador alguno). */
  track(adId: string, placement: AdPlacement, type: AdEventType): Promise<void>;
  report(adId: string, reason: string): Promise<void>;
}

const METRICS_KEY = 'aquasense_ads_metrics_v1';
const REPORTS_KEY = 'aquasense_ads_reports_v1';
const MAX_REPORTS = 50;

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Vigente = activo y con la fecha de hoy dentro de su rango. */
export const isAdLive = (ad: Ad, day = today()) => ad.status === 'active' && day >= ad.startDate && day <= ad.endDate;

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const adsService: AdsService = {
  async listForPlacement({ placement, zone }) {
    return SEED_ADS.filter((ad) => isAdLive(ad) && ad.placements.includes(placement) && ad.zones.includes(zone));
  },

  async getById(id, zone) {
    const ad = SEED_ADS.find((item) => item.id === id);
    return ad && isAdLive(ad) && ad.zones.includes(zone) ? ad : null;
  },

  async track(adId, placement, type) {
    const metrics = await readJson<Record<string, { impressions: number; clicks: number }>>(METRICS_KEY, {});
    const key = `${adId}|${placement}|${today()}`;
    const current = metrics[key] ?? { impressions: 0, clicks: 0 };
    if (type === 'impression') current.impressions += 1;
    else current.clicks += 1;
    metrics[key] = current;
    await AsyncStorage.setItem(METRICS_KEY, JSON.stringify(metrics)).catch(() => {});
  },

  async report(adId, reason) {
    const reports = await readJson<{ adId: string; reason: string; createdAt: string }[]>(REPORTS_KEY, []);
    reports.push({ adId, reason: reason.slice(0, 200), createdAt: new Date().toISOString() });
    await AsyncStorage.setItem(REPORTS_KEY, JSON.stringify(reports.slice(-MAX_REPORTS))).catch(() => {});
  },
};
