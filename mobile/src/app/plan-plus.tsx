import React, { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { BellRing, CalendarClock, ChevronLeft, ClipboardCheck, ShieldAlert } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Caption, Card, Heading, IconTile, PrimaryButton, SecondaryButton, usePalette } from '@/components/ui/Base';
import { PLUS_PRICE_LPS_YEAR, SUBSCRIPTION_CTA_ENABLED, SUBSCRIPTION_WHATSAPP } from '@/utils/config';

const WHATSAPP_MESSAGE = 'Hola, quiero contratar el Plan Plus de AquaSense para mi hogar.';

const INCLUDES = [
  { icon: ClipboardCheck, text: 'Todo lo del Plan Básico: nivel del tanque en % y litros, días de reserva, historial y alertas dentro de la app.' },
  { icon: BellRing, text: 'Avisos por WhatsApp o SMS cuando llega el agua, el nivel está bajo o el tanque está lleno.' },
  { icon: CalendarClock, text: 'Así no pierdes tu turno de agua aunque no tengas la app abierta.' },
] as const;

const lempiras = (n: number) => `L ${Math.round(n).toLocaleString('en-US')}`;

/** Contratación del Plan Plus. El mensaje no lleva ningún dato de la cuenta ni del tanque. */
export default function PlanPlusScreen() {
  const p = usePalette();
  const [error, setError] = useState('');
  if (!SUBSCRIPTION_CTA_ENABLED) return <Redirect href="/" />;

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const contract = async () => {
    setError('');
    try {
      await Linking.openURL(`https://wa.me/${SUBSCRIPTION_WHATSAPP}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`);
    } catch {
      setError('No pudimos abrir WhatsApp. Inténtalo de nuevo.');
    }
  };

  return (
    <Screen>
      <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={back} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36 }}>
        <ChevronLeft size={20} color={p.accent} />
        <Text style={{ fontWeight: '600', color: p.accent }}>Volver</Text>
      </Pressable>

      <Heading>Plan Plus para tu hogar</Heading>

      <Card style={{ gap: 14 }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: p.textPrimary }}>Qué incluye</Text>
        {INCLUDES.map(({ icon: Icon, text }) => (
          <View key={text} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <IconTile size={36}>
              <Icon size={18} color={p.accent} />
            </IconTile>
            <Text style={{ flex: 1, fontSize: 13.5, lineHeight: 20, color: p.textPrimary, paddingTop: 1 }}>{text}</Text>
          </View>
        ))}
      </Card>

      <Card style={{ gap: 4 }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: p.textPrimary }}>Precio</Text>
        <Text style={{ fontSize: 24, fontWeight: '800', color: p.accent }}>{lempiras(PLUS_PRICE_LPS_YEAR)} por año</Text>
        <Text style={{ fontSize: 13.5, color: p.textSecondary }}>Equivale a {lempiras(PLUS_PRICE_LPS_YEAR / 12)} al mes. Pago por adelantado.</Text>
        <Caption>Aproximadamente el costo de dos barriles de agua al mes.</Caption>
      </Card>

      <Card style={{ gap: 6 }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: p.textPrimary }}>Cómo se contrata</Text>
        <Text style={{ fontSize: 13.5, lineHeight: 20, color: p.textSecondary }}>
          Escríbenos por WhatsApp, te indicamos cómo pagar (transferencia, billetera electrónica o tarjeta) y activamos tu plan.
        </Text>
        <Caption>Te recordamos 30 días antes de renovar.</Caption>
      </Card>

      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
        <ShieldAlert size={16} color={p.textMuted} style={{ marginTop: 2 }} />
        <Caption style={{ flex: 1 }}>AquaSense informa y estima, pero no garantiza el suministro de agua.</Caption>
      </View>

      {error ? (
        <Text accessibilityRole="alert" style={{ fontSize: 13, fontWeight: '600', color: '#B91C1C' }}>
          {error}
        </Text>
      ) : null}

      <View style={{ gap: 10 }}>
        {SUBSCRIPTION_WHATSAPP ? (
          <PrimaryButton label="Contratar por WhatsApp" onPress={() => void contract()} />
        ) : (
          <View accessibilityRole="text" style={{ minHeight: 52, borderRadius: 16, backgroundColor: p.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: p.textMuted }}>Próximamente</Text>
          </View>
        )}
        <SecondaryButton label="Volver" onPress={back} />
      </View>
    </Screen>
  );
}
