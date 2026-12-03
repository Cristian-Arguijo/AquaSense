import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { EyeOff, Info } from 'lucide-react-native';
import { Card, usePalette } from '@/components/ui/Base';
import { ContextMenu } from '@/components/ui/Overlays';
import { useAds } from '@/context/AdsContext';
import { useAquaSense } from '@/context/AquaSenseContext';
import { AdArt } from './AdArt';
import { AdLabel, AdLogo } from './AdParts';
import { openCta, useAdImpression } from './adActions';

const PLACEMENT = 'dashboard_banner' as const;

/** AD-01: banner discreto en Inicio, siempre debajo de la información del tanque. Sin anuncio no ocupa espacio. */
export const AdBanner: React.FC = () => {
  const p = usePalette();
  const router = useRouter();
  const { showToast } = useAquaSense();
  const { adFor, hide, trackClick, setDisclosureOpen } = useAds();
  const ad = adFor(PLACEMENT);
  useAdImpression(ad, PLACEMENT);
  if (!ad) return null;

  const openDetail = () => {
    trackClick(ad.id, PLACEMENT);
    router.push(`/ads/${ad.id}?from=${PLACEMENT}` as never);
  };
  const primary = ad.cta[0];
  const onAction = async () => {
    if (!primary) return openDetail();
    trackClick(ad.id, PLACEMENT);
    if (!(await openCta(primary))) showToast({ message: 'No se pudo abrir la acción.', variant: 'error' });
  };

  return (
    <Card padded={false} style={{ overflow: 'hidden' }}>
      <View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Anuncio de ${ad.advertiserName}: ${ad.headline}`} onPress={openDetail}>
          <AdArt kind={ad.art} color={ad.color} height={92} />
        </Pressable>
        <View pointerEvents="none" style={{ position: 'absolute', left: 10, top: 10 }}>
          <AdLabel onDark />
        </View>
        <View style={{ position: 'absolute', right: 6, top: 4, backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 20 }}>
          <ContextMenu
            label={`Opciones del anuncio de ${ad.advertiserName}`}
            color="#fff"
            items={[
              { id: 'why', label: '¿Por qué veo este anuncio?', icon: <Info size={18} color="#006DAD" />, onSelect: () => setDisclosureOpen(true) },
              { id: 'hide', label: 'Ocultar por ahora', icon: <EyeOff size={18} color="#94A3B8" />, onSelect: () => hide(PLACEMENT) },
            ]}
          />
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Ver anuncio de ${ad.advertiserName}`} onPress={openDetail} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <AdLogo name={ad.advertiserName} color={ad.color} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontSize: 11.5, color: p.textMuted }}>{ad.advertiserName}</Text>
            <Text numberOfLines={2} style={{ fontSize: 13.5, fontWeight: '700', color: p.textPrimary }}>{ad.headline}</Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${primary ? primary.label : 'Ver más'} · Anuncio de ${ad.advertiserName}`}
          onPress={() => void onAction()}
          style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 14, borderRadius: 12, backgroundColor: ad.color, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}
        >
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#fff' }}>{primary ? 'Contactar' : 'Ver más'}</Text>
        </Pressable>
      </View>
    </Card>
  );
};
