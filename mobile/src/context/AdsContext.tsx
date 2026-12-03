import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Ad, AdPlacement } from '@/types/ad';
import { adsService } from '@/services/ads/adsService';
import { ADS_ENABLED, ADS_ZONE } from '@/utils/config';

const ROTATION_KEY = 'aquasense_ads_rotation_v1';
const PLACEMENTS: AdPlacement[] = ['dashboard_banner', 'pipas_card'];

type AdsValue = {
  enabled: boolean;
  /** Anuncio de este espacio en la sesión actual (null: no hay, está oculto o la publicidad está apagada). */
  adFor: (placement: AdPlacement) => Ad | null;
  getAd: (id: string) => Promise<Ad | null>;
  hide: (placement: AdPlacement) => void;
  /** Una impresión por anuncio, espacio y sesión. */
  trackImpression: (adId: string, placement: AdPlacement) => void;
  trackClick: (adId: string, placement: AdPlacement) => void;
  report: (adId: string, reason: string) => Promise<void>;
  disclosureOpen: boolean;
  setDisclosureOpen: (open: boolean) => void;
};

const Context = createContext<AdsValue | null>(null);

export function AdsProvider({ children }: React.PropsWithChildren) {
  const [chosen, setChosen] = useState<Partial<Record<AdPlacement, Ad>>>({});
  const [hidden, setHidden] = useState<Partial<Record<AdPlacement, boolean>>>({});
  const [disclosureOpen, setDisclosureOpen] = useState(false);
  const seenImpressions = useRef(new Set<string>());
  const loaded = useRef(new Map<string, Ad>());

  // Rotación equitativa: en cada sesión toca el siguiente anuncio vigente de cada espacio (turno persistido).
  useEffect(() => {
    if (!ADS_ENABLED) return;
    let cancelled = false;
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(ROTATION_KEY);
        const turns: Partial<Record<AdPlacement, number>> = raw ? JSON.parse(raw) : {};
        const next: Partial<Record<AdPlacement, Ad>> = {};
        for (const placement of PLACEMENTS) {
          const list = await adsService.listForPlacement({ placement, zone: ADS_ZONE });
          list.forEach((ad) => loaded.current.set(ad.id, ad));
          if (list.length === 0) continue;
          // Un anuncio fijo (p. ej. HidroRuta en pipas) se muestra siempre y no gasta turno de rotación.
          const featured = list.find((ad) => ad.featured);
          if (featured) {
            next[placement] = featured;
            continue;
          }
          const turn = turns[placement] ?? 0;
          next[placement] = list[turn % list.length];
          turns[placement] = (turn + 1) % 1000;
        }
        await AsyncStorage.setItem(ROTATION_KEY, JSON.stringify(turns)).catch(() => {});
        if (!cancelled) setChosen(next);
      } catch {
        // Sin anuncio: la pantalla funciona igual.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const adFor = useCallback((placement: AdPlacement) => (ADS_ENABLED && !hidden[placement] ? chosen[placement] ?? null : null), [chosen, hidden]);
  const getAd = useCallback(
    async (id: string) => {
      if (!ADS_ENABLED) return null;
      const cached = loaded.current.get(id);
      if (cached) return cached;
      try {
        return await adsService.getById(id, ADS_ZONE);
      } catch {
        return null;
      }
    },
    []
  );
  const hide = useCallback((placement: AdPlacement) => setHidden((current) => ({ ...current, [placement]: true })), []);
  const trackImpression = useCallback((adId: string, placement: AdPlacement) => {
    const key = `${adId}|${placement}`;
    if (seenImpressions.current.has(key)) return;
    seenImpressions.current.add(key);
    void adsService.track(adId, placement, 'impression').catch(() => {});
  }, []);
  const trackClick = useCallback((adId: string, placement: AdPlacement) => void adsService.track(adId, placement, 'click').catch(() => {}), []);
  const report = useCallback((adId: string, reason: string) => adsService.report(adId, reason), []);

  const value = useMemo<AdsValue>(
    () => ({ enabled: ADS_ENABLED, adFor, getAd, hide, trackImpression, trackClick, report, disclosureOpen, setDisclosureOpen }),
    [adFor, getAd, hide, trackImpression, trackClick, report, disclosureOpen]
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useAds() {
  const value = useContext(Context);
  if (!value) throw new Error('useAds requiere AdsProvider');
  return value;
}
