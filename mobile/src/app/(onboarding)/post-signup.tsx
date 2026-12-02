import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowRight, Bell, Check, Cloud, Mail, RefreshCw } from 'lucide-react-native';
import { F, FlowButton, FlowHeader, FlowShell, H1, InfoRow, Lead, SoftCard } from '@/components/flow/FlowKit';
import { GoogleLogoIcon, PostSignupTankIllustration } from '@/components/flow/Illustrations';
import { useAuth } from '@/context/AuthContext';
import { useSensor } from '@/context/SensorContext';

export default function PostSignupWelcomeScreen() {
  const { user, signOut } = useAuth();
  const sensor = useSensor();
  const isGoogle = user?.provider === 'google';

  return (
    <FlowShell header={<FlowHeader onBack={() => void signOut()} />}>
      <View style={{ alignItems: 'center' }}>
        <PostSignupTankIllustration />
        <H1 style={{ marginTop: 8 }}>¡Bienvenido a AquaSense!</H1>
        <Lead style={{ marginTop: 8, fontSize: 13.5, maxWidth: 310 }}>
          {isGoogle
            ? 'Tu cuenta de Google se vinculó correctamente. Ahora vamos a configurar tu primer tanque para empezar.'
            : 'Tu cuenta con correo electrónico se creó correctamente. Ahora vamos a configurar tu primer tanque para empezar.'}
        </Lead>

        <View style={{ width: '100%', marginTop: 16, borderRadius: 16, borderWidth: 1, borderColor: F.border, backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {isGoogle ? (
              <GoogleLogoIcon size={32} />
            ) : (
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#EBF4FC', alignItems: 'center', justifyContent: 'center' }}>
                <Mail size={16} color={F.link} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontSize: 14.5, fontWeight: '700', color: F.ink }}>{user?.name}</Text>
              <Text numberOfLines={1} style={{ fontSize: 12.5, color: F.muted, marginTop: 2 }}>{user?.contact}</Text>
            </View>
          </View>
          <View accessibilityLabel="Cuenta vinculada" style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: F.success, alignItems: 'center', justifyContent: 'center' }}>
            <Check size={14} color="#fff" strokeWidth={3} />
          </View>
        </View>

        <SoftCard style={{ width: '100%', marginTop: 14, padding: 16, gap: 14 }}>
          <InfoRow big icon={<Cloud size={18} color={F.icon} />} title="Tu información segura" text="Tus tanques se guardan en la nube." />
          <InfoRow big icon={<RefreshCw size={18} color={F.icon} />} title="Accede en cualquier dispositivo" text="Recupera tu información cuando lo necesites." />
          <InfoRow big icon={<Bell size={18} color={F.icon} />} title="Alertas y control" text="Recibe notificaciones del nivel de agua y turnos." />
        </SoftCard>

        <View accessibilityElementsHidden style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 16, height: 6, borderRadius: 3, backgroundColor: F.link }} />
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#CBD5E1' }} />
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#CBD5E1' }} />
        </View>
      </View>

      <View style={{ marginTop: 16, gap: 10 }}>
        <FlowButton
          label="Configurar mi primer tanque"
          iconRight={<ArrowRight size={16} color="#fff" />}
          onPress={() => {
            sensor.completeWelcome();
            router.replace('/(onboarding)/tank-setup');
          }}
        />
        {/* «Hacerlo más tarde»: entra al Dashboard sin crear ningún tanque */}
        <FlowButton label="Hacerlo más tarde" variant="outline" onPress={() => sensor.skipOnboarding()} />
        <Text style={{ fontSize: 11, color: '#7A8DA3', textAlign: 'center' }}>Prototipo local · Respaldo y sincronización en la nube simulados</Text>
      </View>
    </FlowShell>
  );
}
