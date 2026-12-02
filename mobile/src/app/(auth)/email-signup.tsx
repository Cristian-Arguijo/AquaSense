import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Lock, Mail, User } from 'lucide-react-native';
import { CheckBox, F, FieldError, FlowButton, FlowDialog, FlowField, FlowHeader, FlowShell, H1, Lead, OrDivider } from '@/components/flow/FlowKit';
import { GoogleAccountModal, GoogleButton } from '@/components/flow/GoogleAccountModal';
import { EmailSignupIllustration } from '@/components/flow/Illustrations';
import { useFlowAuth } from '@/components/flow/useFlowAuth';
import { useAuth } from '@/context/AuthContext';

interface Errors { name?: string; email?: string; password?: string; confirmPassword?: string; terms?: string; form?: string }
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EmailSignupScreen() {
  const auth = useAuth();
  const { googleOpen, openGoogle, closeGoogle, selectGoogleAccount } = useFlowAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [legal, setLegal] = useState<'terms' | 'privacy' | null>(null);
  const clear = (key: keyof Errors) => errors[key] && setErrors((p) => ({ ...p, [key]: undefined }));

  const validate = (): Errors => {
    const e: Errors = {};
    const n = name.trim();
    const m = email.trim();
    if (!n) e.name = 'Ingresa tu nombre completo.';
    else if (n.length < 2) e.name = 'El nombre debe tener al menos 2 caracteres.';
    if (!m) e.email = 'Ingresa tu correo electrónico.';
    else if (!emailRegex.test(m)) e.email = 'Ingresa un correo electrónico con formato válido.';
    if (!password) e.password = 'Ingresa una contraseña.';
    else if (password.length < 8) e.password = 'La contraseña debe tener al menos 8 caracteres.';
    else if (!/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(password) || !/\d/.test(password)) e.password = 'Combina letras y números en tu contraseña.';
    if (!confirm) e.confirmPassword = 'Confirma tu contraseña.';
    else if (confirm !== password) e.confirmPassword = 'Las contraseñas no coinciden.';
    if (!accepted) e.terms = 'Debes aceptar los Términos de uso y la Política de privacidad.';
    return e;
  };

  const submit = async () => {
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length > 0) return;
    setSubmitting(true);
    try {
      await auth.signUp({ name: name.trim(), contact: email.trim(), zone: '', password });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No pudimos crear tu cuenta. Intenta de nuevo.';
      setErrors(/cuenta/i.test(message) ? { email: message } : { form: message });
      setSubmitting(false);
    }
  };

  return (
    <FlowShell header={<FlowHeader onBack={() => router.back()} />}>
      <View style={{ alignItems: 'center' }}>
        <EmailSignupIllustration />
        <H1 style={{ marginTop: 6 }}>Crear cuenta con correo</H1>
        <Lead style={{ marginTop: 6, fontSize: 13.5, maxWidth: 310 }}>Regístrate para guardar tus tanques, sincronizar tu información y no perder tus datos.</Lead>
      </View>

      <View style={{ marginTop: 16, gap: 10 }}>
        <FlowField label="Nombre completo" value={name} onChange={(v) => { setName(v); clear('name'); }} placeholder="Ej. Maxuel Vega" icon={<User size={20} color={F.icon} />} error={errors.name} autoComplete="name" />
        <FlowField label="Correo electrónico" value={email} onChange={(v) => { setEmail(v); clear('email'); }} placeholder="Ej. usuario.demo@example.com" icon={<Mail size={20} color={F.icon} />} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <FlowField label="Contraseña" secure value={password} onChange={(v) => { setPassword(v); clear('password'); }} placeholder="Mínimo 8 caracteres, letras y números" icon={<Lock size={20} color={F.icon} />} error={errors.password} autoCapitalize="none" autoComplete="new-password" />
        <FlowField label="Confirmar contraseña" secure value={confirm} onChange={(v) => { setConfirm(v); clear('confirmPassword'); }} placeholder="Repite tu contraseña" icon={<Lock size={20} color={F.icon} />} error={errors.confirmPassword} autoCapitalize="none" autoComplete="new-password" />

        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <CheckBox checked={accepted} invalid={!!errors.terms} label="Acepto los Términos de uso y la Política de privacidad" onToggle={() => { setAccepted((a) => !a); clear('terms'); }} />
            <Text style={{ flex: 1, fontSize: 12.5, color: '#334155', lineHeight: 18, marginLeft: -6 }}>
              Acepto los{' '}
              <Text onPress={() => setLegal('terms')} style={{ color: F.link, fontWeight: '600', textDecorationLine: 'underline' }}>Términos de uso</Text>
              {' '}y la{' '}
              <Text onPress={() => setLegal('privacy')} style={{ color: F.link, fontWeight: '600', textDecorationLine: 'underline' }}>Política de privacidad</Text>
            </Text>
          </View>
          {errors.terms ? <FieldError text={errors.terms} /> : null}
        </View>

        {errors.form ? <FieldError text={errors.form} /> : null}
        <FlowButton label="Crear cuenta" loading={submitting} loadingLabel="Creando cuenta..." onPress={() => void submit()} />
      </View>

      <OrDivider />
      <GoogleButton onPress={openGoogle} />
      <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 13.5, fontWeight: '500', color: F.ink }}>¿Ya tienes una cuenta?</Text>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/(auth)/login')} style={{ minHeight: 44, paddingHorizontal: 6, justifyContent: 'center' }}>
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: F.link }}>Iniciar sesión</Text>
        </Pressable>
      </View>

      <FlowDialog open={!!legal} onClose={() => setLegal(null)} title={legal === 'terms' ? 'Términos de uso' : 'Política de privacidad'}>
        <Text style={{ fontSize: 13, color: F.muted, lineHeight: 20 }}>
          {legal === 'terms'
            ? 'Copanbyte AquaSense se encuentra en etapa de prototipo local. Los registros de usuario, alertas y respaldo en la nube son simulados localmente en este dispositivo.'
            : 'En esta demostración no se envían datos personales a servidores externos ni se almacenan contraseñas en texto claro.'}
        </Text>
        <FlowButton label="Entendido" style={{ marginTop: 16, height: 44 }} onPress={() => setLegal(null)} />
      </FlowDialog>
      <GoogleAccountModal open={googleOpen} onClose={closeGoogle} onSelectAccount={selectGoogleAccount} />
    </FlowShell>
  );
}
