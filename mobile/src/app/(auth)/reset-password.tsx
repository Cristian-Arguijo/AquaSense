import React, { useEffect, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AuthButton, AuthField, AuthFrame } from '@/components/auth/AuthFrame';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { useAuth } from '@/context/AuthContext';
import { isStrongPassword } from '@/utils/validation';
export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ contact?: string }>(); const { resetPassword, requestPasswordReset } = useAuth(); const contact = params.contact ?? '';
  const [code, setCode] = useState(''); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(false); const [seconds, setSeconds] = useState(30);
  useEffect(() => { if (!seconds) return; const timer = setTimeout(() => setSeconds((s) => s - 1), 1000); return () => clearTimeout(timer); }, [seconds]);
  const resend = async () => { try { await requestPasswordReset(contact); setSeconds(30); setError('Se envió la solicitud. Si existe una cuenta, recibirás un código.'); } catch (e) { setError(e instanceof Error ? e.message : 'No pudimos reenviar el código.'); } };
  const submit = async () => { setError(''); if (!/^\d{6}$/.test(code)) return setError('Ingresa el código de 6 dígitos.'); if (!isStrongPassword(password)) return setError('La contraseña debe tener al menos 8 caracteres, letras y números.'); if (password !== confirm) return setError('Las contraseñas no coinciden.'); setLoading(true); try { await resetPassword(contact, code, password); router.replace({ pathname: '/(auth)/login', params: { success: '1' } }); } catch (e) { setError(e instanceof Error ? e.message : 'No pudimos cambiar la contraseña.'); } finally { setLoading(false); } };
  return <AuthFrame title="Código y contraseña nueva" subtitle="Escribe el código de seis dígitos que recibiste."><AuthField label="Código de 6 dígitos" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" textContentType="oneTimeCode" /><PasswordInput label="Nueva contraseña" value={password} onChangeText={setPassword} autoComplete="new-password" /><PasswordStrength value={password} /><PasswordInput label="Confirmar contraseña" value={confirm} onChangeText={setConfirm} autoComplete="new-password" /><Pressable disabled={seconds > 0} onPress={resend}><Text style={{ color: seconds ? '#667085' : '#087FA8' }}>{seconds ? `Reenviar código en ${seconds}s` : 'Reenviar código'}</Text></Pressable><Text style={{ fontSize: 12, color: '#667085' }}>Código de prueba: 123456. El código 000000 simula un código inválido.</Text>{!!error && <Text style={{ color: error.includes('Se envió') ? '#047857' : '#B91C1C' }}>{error}</Text>}<AuthButton label={loading ? 'Guardando…' : 'Cambiar contraseña'} disabled={loading} onPress={submit} /></AuthFrame>;
}
