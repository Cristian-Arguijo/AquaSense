import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Cloud, Mail } from 'lucide-react-native';
import { F, FlowButton, FlowHeader, FlowShell, H1, InfoRow, Lead, OrDivider, SoftCard, TextLink } from '@/components/flow/FlowKit';
import { GoogleAccountModal, GoogleButton } from '@/components/flow/GoogleAccountModal';
import { CreateAccountIllustration } from '@/components/flow/Illustrations';
import { useFlowAuth } from '@/components/flow/useFlowAuth';

export default function CreateAccountScreen() {
  const { googleOpen, openGoogle, closeGoogle, selectGoogleAccount, continueAsGuest } = useFlowAuth();
  const [busy, setBusy] = useState(false);
  return (
    <FlowShell header={<FlowHeader onBack={() => router.back()} />}>
      <View style={{ alignItems: 'center' }}>
        <CreateAccountIllustration />
        <H1 size={26} style={{ marginTop: 8 }}>Crea tu cuenta</H1>
        <Lead style={{ marginTop: 8, maxWidth: 300 }}>Guarda tus tanques, sincroniza tu información y recupérala en cualquier dispositivo.</Lead>
        <View style={{ width: '100%', marginTop: 20, gap: 12 }}>
          <GoogleButton onPress={openGoogle} />
          <FlowButton label="Crear cuenta con correo" variant="soft" icon={<Mail size={20} color={F.icon} />} onPress={() => router.push('/(auth)/email-signup')} />
        </View>
        <OrDivider />
        <Text style={{ fontSize: 14, fontWeight: '700', color: F.ink }}>¿Ya tienes una cuenta?</Text>
        <FlowButton label="Iniciar sesión" style={{ marginTop: 12 }} onPress={() => router.push('/(auth)/login')} />
        <TextLink
          label={busy ? 'Entrando...' : 'Continuar sin cuenta'}
          onPress={() => {
            if (busy) return;
            setBusy(true);
            continueAsGuest().finally(() => setBusy(false));
          }}
        />
      </View>
      <SoftCard style={{ marginTop: 12 }}>
        <InfoRow big icon={<Cloud size={20} color={F.icon} />} title="Tu información siempre segura" text="Tus tanques y configuraciones se guardan en la nube de forma segura." />
      </SoftCard>
      <GoogleAccountModal open={googleOpen} onClose={closeGoogle} onSelectAccount={selectGoogleAccount} />
    </FlowShell>
  );
}
