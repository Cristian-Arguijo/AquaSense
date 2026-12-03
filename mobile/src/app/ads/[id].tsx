import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, Flag, Globe, HelpCircle, MessageCircle, Phone } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Caption, Card, Heading, PrimaryButton, SecondaryButton, usePalette } from '@/components/ui/Base';
import { BottomSheet } from '@/components/ui/Overlays';
import { AdArt } from '@/components/ads/AdArt';
import { AdLabel, AdLogo } from '@/components/ads/AdParts';
import { openCta } from '@/components/ads/adActions';
import { useAds } from '@/context/AdsContext';
import { useAquaSense } from '@/context/AquaSenseContext';
import { AD_CATEGORY_LABEL, type Ad, type AdCta } from '@/types/ad';
import { ADS_ZONE_LABELS } from '@/utils/config';

const REPORT_REASONS = ['Es engañoso', 'Contenido ofensivo', 'No debería estar aquí', 'Otro motivo'];
const CTA_ICON = { call: Phone, whatsapp: MessageCircle, web: Globe } as const;

/** AD-03: detalle del anuncio. Abrirlo no envía ningún dato del usuario al anunciante. */
export default function AdDetailScreen() {
  const p = usePalette();
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const placement = from === 'pipas_card' ? 'pipas_card' : 'dashboard_banner';
  const { getAd, trackClick, report, setDisclosureOpen } = useAds();
  const { showToast } = useAquaSense();
  const [ad, setAd] = useState<Ad | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    void getAd(String(id)).then((found) => { if (mounted) { setAd(found); setLoaded(true); } });
    return () => { mounted = false; };
  }, [getAd, id]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const onCta = async (cta: AdCta) => {
    if (!ad) return;
    trackClick(ad.id, placement);
    if (!(await openCta(cta))) showToast({ message: 'No se pudo abrir la acción.', variant: 'error' });
  };
  const sendReport = async (reason: string) => {
    if (!ad) return;
    setReportOpen(false);
    await report(ad.id, reason).catch(() => {});
    showToast({ message: 'Gracias, recibimos tu reporte.', variant: 'success' });
  };

  const header = (
    <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={back} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36 }}>
      <ChevronLeft size={20} color={p.accent} />
      <Text style={{ fontWeight: '600', color: p.accent }}>Volver</Text>
    </Pressable>
  );

  if (!ad) {
    return (
      <Screen>
        {header}
        <Caption>{loaded ? 'Este anuncio ya no está disponible.' : 'Cargando…'}</Caption>
      </Screen>
    );
  }

  return (
    <Screen>
      {header}
      <Card padded={false} style={{ overflow: 'hidden' }}>
        <View>
          <AdArt kind={ad.art} color={ad.color} height={150} />
          <View style={{ position: 'absolute', left: 12, top: 12 }}><AdLabel onDark /></View>
        </View>
        <View style={{ padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <AdLogo name={ad.advertiserName} color={ad.color} size={48} />
            <View style={{ flex: 1 }}>
              <Heading style={{ fontSize: 18 }}>{ad.advertiserName}</Heading>
              <Caption>{AD_CATEGORY_LABEL[ad.category]} · {ad.zones.map((z) => ADS_ZONE_LABELS[z] ?? z).join(', ')}</Caption>
            </View>
          </View>
          <Text style={{ fontSize: 15, fontWeight: '700', color: p.textPrimary }}>{ad.headline}</Text>
          <Text style={{ fontSize: 14, lineHeight: 20, color: p.textSecondary }}>{ad.body}</Text>
          {ad.highlights.length > 0 && (
            <View style={{ gap: 8 }}>
              {ad.highlights.map((item) => (
                <View key={item} style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: ad.color, marginTop: 7 }} />
                  <Text style={{ flex: 1, fontSize: 13.5, lineHeight: 20, color: p.textPrimary }}>{item}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </Card>

      {ad.cta.length > 0 && (
        <View style={{ gap: 10 }}>
          {ad.cta.map((cta, index) => {
            const Icon = CTA_ICON[cta.type];
            return index === 0 ? (
              <PrimaryButton key={cta.type} label={cta.label} onPress={() => void onCta(cta)} />
            ) : (
              <SecondaryButton key={cta.type} label={cta.label} icon={<Icon size={18} color={p.accent} />} onPress={() => void onCta(cta)} />
            );
          })}
        </View>
      )}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <Pressable accessibilityRole="button" onPress={() => setDisclosureOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40 }}>
          <HelpCircle size={16} color={p.textMuted} />
          <Text style={{ fontSize: 12.5, color: p.textMuted }}>¿Por qué veo este anuncio?</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setReportOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40 }}>
          <Flag size={16} color={p.textMuted} />
          <Text style={{ fontSize: 12.5, color: p.textMuted }}>Reportar anuncio</Text>
        </Pressable>
      </View>

      <BottomSheet open={reportOpen} onClose={() => setReportOpen(false)} title="Reportar anuncio" subtitle="Elige un motivo">
        <View style={{ gap: 8, paddingBottom: 8 }}>
          {REPORT_REASONS.map((reason) => (
            <SecondaryButton key={reason} label={reason} onPress={() => void sendReport(reason)} />
          ))}
        </View>
      </BottomSheet>
    </Screen>
  );
}
