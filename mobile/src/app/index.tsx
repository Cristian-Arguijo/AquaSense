import React from 'react';
import { Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { ArrowRight, Bell, Cloud, Droplets } from 'lucide-react-native';
import { FlowButton, FlowHeader, FlowShell, F, H1, InfoRow, Lead, SoftCard, TextLink } from '@/components/flow/FlowKit';
import { WelcomeHeroIllustration } from '@/components/flow/Illustrations';
import { useFlowAuth } from '@/components/flow/useFlowAuth';
import { useAuth } from '@/context/AuthContext';
import { useSensor } from '@/context/SensorContext';

export default function WelcomeRoute() {
  const auth = useAuth();
  const sensor = useSensor();
  const { continueAsGuest } = useFlowAuth();
  const [busy, setBusy] = React.useState(false);

  if (auth.status === 'cargando' || !sensor.hydrated) return null;
  if (auth.isAuthenticated) {
    if (sensor.onboardingDone) return <Redirect href="/(tabs)" />;
    return <Redirect href={auth.isGuest || sensor.sawWelcome ? '/(onboarding)/tank-setup' : '/(onboarding)/post-signup'} />;
  }

  return (
    <FlowShell header={<FlowHeader showBack={false} />}>
      <View style={{ alignItems: 'center', paddingTop: 4 }}>
        <WelcomeHeroIllustration />
        <H1 size={25} style={{ marginTop: 8, maxWidth: 320 }}>Control inteligente de tus tanques de agua</H1>
        <Lead style={{ marginTop: 10 }}>
          Monitorea el nivel en tiempo real, administra varios tanques y recibe alertas oportunas desde cualquier dispositivo.
        </Lead>
        <SoftCard style={{ width: '100%', marginTop: 20, gap: 10 }}>
          <InfoRow icon={<Droplets size={16} color={F.link} />} title="Simulación y monitoreo continuo" text="Visualiza litros disponibles y consumo estimado." />
          <InfoRow icon={<Bell size={16} color={F.link} />} title="Alertas y turnos de suministro" text="Anticípate a niveles bajos y optimiza tu llenado." />
          <InfoRow icon={<Cloud size={16} color={F.link} />} title="Respaldo multi-dispositivo" text="Guarda tus configuraciones de forma segura." />
        </SoftCard>
      </View>
      <View style={{ marginTop: 24, alignItems: 'center', gap: 12 }}>
        <FlowButton label="Comenzar" iconRight={<ArrowRight size={16} color="#fff" />} onPress={() => router.push('/(auth)/create-account')} />
        <FlowButton label="Ya tengo una cuenta" variant="outline" onPress={() => router.push('/(auth)/login')} />
        <TextLink
          label={busy ? 'Entrando...' : 'Continuar sin cuenta'}
          onPress={() => {
            if (busy) return;
            setBusy(true);
            continueAsGuest().finally(() => setBusy(false));
          }}
        />
      </View>
      <Text style={{ marginTop: 'auto' }} />
    </FlowShell>
  );
}
