import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Cloud, Lock, Mail } from 'lucide-react-native';
import { CheckBox, F, FieldError, FlowButton, FlowDialog, FlowField, FlowHeader, FlowShell, H1, InfoRow, Lead, OrDivider, SoftCard } from '@/components/flow/FlowKit';
import { GoogleAccountModal, GoogleButton } from '@/components/flow/GoogleAccountModal';
import { LoginIllustration } from '@/components/flow/Illustrations';
import { useFlowAuth } from '@/components/flow/useFlowAuth';
import { useAuth } from '@/context/AuthContext';
import { DEMO_EMAIL_EXISTING_USER, DEMO_EMAIL_NEW_USER, DEMO_PASSWORD } from '@/services/auth/demoProfiles';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const auth = useAuth();
  const { googleOpen, openGoogle, closeGoogle, selectGoogleAccount } = useFlowAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

  const submit = async () => {
    const e: typeof errors = {};
    const m = email.trim();
    if (!m) e.email = 'Ingresa tu correo electrónico.';
    else if (!emailRegex.test(m)) e.email = 'Ingresa un correo electrónico válido.';
    if (!password) e.password = 'Ingresa tu contraseña.';
    else if (password.length < 8) e.password = 'La contraseña debe tener al menos 8 caracteres.';
    setErrors(e);
    if (e.email || e.password) return;
    setSubmitting(true);
    try {
      await auth.signIn(m, password);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'No pudimos iniciar sesión. Intenta de nuevo.' });
      setSubmitting(false);
    }
  };

  const fillDemo = (who: typeof DEMO_EMAIL_EXISTING_USER) => {
    setEmail(who.email);
    setPassword(DEMO_PASSWORD);
    setErrors({});
  };

  return (
    <FlowShell header={<FlowHeader onBack={() => router.back()} />}>
      <View style={{ alignItems: 'center' }}>
        <LoginIllustration />
        <H1 size={26} style={{ marginTop: 6 }}>Iniciar sesión</H1>
        <Lead style={{ marginTop: 6, fontSize: 13.5, maxWidth: 310 }}>Accede a tu cuenta para ver tus tanques, configuraciones y sincronizar tu información.</Lead>
      </View>

      <View style={{ marginTop: 16, gap: 10 }}>
        <FlowField label="Correo electrónico" value={email} onChange={(v) => { setEmail(v); if (errors.email) setErrors((p) => ({ ...p, email: undefined })); }} placeholder="Ej. usuario.demo@example.com" icon={<Mail size={20} color={F.icon} />} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <FlowField label="Contraseña" secure value={password} onChange={(v) => { setPassword(v); if (errors.password) setErrors((p) => ({ ...p, password: undefined })); }} placeholder="Ingresa tu contraseña" icon={<Lock size={20} color={F.icon} />} error={errors.password} autoCapitalize="none" autoComplete="current-password" />

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: remember }} onPress={() => setRemember((r) => !r)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <CheckBox checked={remember} label="Recordarme" onToggle={() => setRemember((r) => !r)} />
            <Text style={{ fontSize: 13, fontWeight: '600', color: F.ink, marginLeft: -14 }}>Recordarme</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => { setForgotEmail(email); setForgotSent(false); setForgotOpen(true); }} style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: F.link }}>¿Olvidaste tu contraseña?</Text>
          </Pressable>
        </View>

        {errors.form ? <FieldError text={errors.form} /> : null}
        <FlowButton label="Iniciar sesión" loading={submitting} loadingLabel="Iniciando sesión..." onPress={() => void submit()} />
      </View>

      <OrDivider />
      <GoogleButton onPress={openGoogle} />
      <SoftCard style={{ marginTop: 16 }}>
        <InfoRow big icon={<Cloud size={20} color={F.icon} />} title="Tu información siempre contigo" text="Accede desde cualquier dispositivo y mantén tus tanques sincronizados." />
      </SoftCard>

      <View style={{ marginTop: 12, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontSize: 13.5, fontWeight: '500', color: F.ink }}>¿No tienes una cuenta?</Text>
          <Pressable accessibilityRole="button" onPress={() => router.replace('/(auth)/create-account')} style={{ minHeight: 44, paddingHorizontal: 6, justifyContent: 'center' }}>
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: F.link }}>Crear cuenta</Text>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" onPress={() => setDemoOpen((o) => !o)} style={{ minHeight: 36, justifyContent: 'center' }}>
          <Text style={{ fontSize: 11.5, fontWeight: '500', color: F.faint, textDecorationLine: 'underline' }}>
            {demoOpen ? 'Ocultar perfiles de demostración' : 'Probar escenario demo (usuario nuevo / existente)'}
          </Text>
        </Pressable>
        {demoOpen ? (
          <View style={{ width: '100%', marginTop: 6, borderRadius: 16, borderWidth: 1, borderColor: F.border, backgroundColor: '#F6FAFE', padding: 10, gap: 6 }}>
            {[
              { label: 'Usuario existente con tanques', who: DEMO_EMAIL_EXISTING_USER },
              { label: 'Usuario nuevo (sin tanques)', who: DEMO_EMAIL_NEW_USER },
            ].map((d) => (
              <Pressable key={d.who.userId} accessibilityRole="button" onPress={() => fillDemo(d.who)} style={({ pressed }) => ({ borderRadius: 12, borderWidth: 1, borderColor: F.border, backgroundColor: pressed ? F.soft : '#fff', paddingHorizontal: 12, paddingVertical: 8 })}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: F.ink }}>{d.label}</Text>
                <Text style={{ fontSize: 12, fontWeight: '500', color: F.link }}>{d.who.email}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <FlowDialog open={forgotOpen} onClose={() => setForgotOpen(false)} title="Recuperar contraseña">
        {forgotSent ? (
          <View style={{ gap: 12 }}>
            <Text style={{ fontSize: 13, color: F.muted, lineHeight: 20 }}>
              Demostración visual completada para <Text style={{ fontWeight: '700', color: F.ink }}>{forgotEmail || 'usuario.demo@example.com'}</Text>. En esta etapa del prototipo no se envían correos reales.
            </Text>
            <FlowButton label="Volver a iniciar sesión" style={{ height: 46 }} onPress={() => setForgotOpen(false)} />
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            <Text style={{ fontSize: 13, color: F.muted, lineHeight: 20 }}>Ingresa tu correo para simular el flujo de recuperación. No se enviarán mensajes reales.</Text>
            <View style={{ borderRadius: 16, borderWidth: 1, borderColor: F.border, paddingHorizontal: 14, paddingVertical: 8 }}>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: F.ink }}>Correo electrónico</Text>
              <TextInput accessibilityLabel="Correo para recuperar contraseña" value={forgotEmail} onChangeText={setForgotEmail} placeholder="Ej. usuario.demo@example.com" placeholderTextColor={F.placeholder} keyboardType="email-address" autoCapitalize="none" style={{ fontSize: 13.5, color: F.ink, paddingVertical: 2 }} />
            </View>
            <FlowButton label="Simular envío de recuperación" style={{ height: 46 }} onPress={() => setForgotSent(true)} />
          </View>
        )}
      </FlowDialog>
      <GoogleAccountModal open={googleOpen} onClose={closeGoogle} onSelectAccount={selectGoogleAccount} />
    </FlowShell>
  );
}
