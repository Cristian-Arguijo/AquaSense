import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Card, usePalette } from '@/components/ui/Base';
import { useAds } from '@/context/AdsContext';
import { AdArt } from './AdArt';
import { AdLabel } from './AdParts';
import { useAdImpression } from './adActions';

const PLACEMENT = 'pipas_card' as const;

/** AD-02: tarjeta patrocinada entre los proveedores de pipas. Sin calificación ni botón «Solicitar». */
export const AdSponsoredCard: React.FC = () => {
  const p = usePalette();
  const router = useRouter();
  const { adFor, trackClick } = useAds();
  const ad = adFor(PLACEMENT);
  useAdImpression(ad, PLACEMENT);
  if (!ad) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Anuncio de ${ad.advertiserName}: ${ad.headline}`}
      onPress={() => {
        trackClick(ad.id, PLACEMENT);
        router.push(`/ads/${ad.id}?from=${PLACEMENT}` as never);
      }}
    >
      <Card padded={false} style={{ flexDirection: 'row', overflow: 'hidden', backgroundColor: p.surfaceMuted }}>
        <View style={{ width: 96, alignSelf: 'stretch', overflow: 'hidden' }}>
          <AdArt kind={ad.art} color={ad.color} height={112} width={96} fit="thumb" />
        </View>
        <View style={{ flex: 1, padding: 12, gap: 4 }}>
          <AdLabel />
          <Text numberOfLines={1} style={{ fontSize: 11.5, color: p.textMuted }}>{ad.advertiserName}</Text>
          <Text numberOfLines={2} style={{ fontSize: 13.5, fontWeight: '700', color: p.textPrimary }}>{ad.headline}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: p.accent }}>Ver más</Text>
            <ChevronRight size={14} color={p.accent} />
          </View>
        </View>
      </Card>
    </Pressable>
  );
};
