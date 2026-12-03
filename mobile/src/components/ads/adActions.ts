import { useCallback } from 'react';
import { Linking } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAds } from '@/context/AdsContext';
import type { Ad, AdCta, AdPlacement } from '@/types/ad';

export function ctaUrl(cta: AdCta): string {
  const value = cta.value.trim();
  if (cta.type === 'call') return `tel:${value.replace(/[^\d+]/g, '')}`;
  if (cta.type === 'whatsapp') return `https://wa.me/${value.replace(/\D/g, '')}`;
  return value;
}

/** Abre la acción del anuncio. Devuelve false si el teléfono no puede abrirla. */
export async function openCta(cta: AdCta): Promise<boolean> {
  try {
    await Linking.openURL(ctaUrl(cta));
    return true;
  } catch {
    return false;
  }
}

/** Cuenta una impresión cuando el anuncio estuvo visible (pantalla en foco) al menos 1 segundo. */
export function useAdImpression(ad: Ad | null, placement: AdPlacement) {
  const { trackImpression } = useAds();
  useFocusEffect(
    useCallback(() => {
      if (!ad) return undefined;
      const timer = setTimeout(() => trackImpression(ad.id, placement), 1000);
      return () => clearTimeout(timer);
    }, [ad, placement, trackImpression])
  );
}
