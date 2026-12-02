import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AuthButton, AuthFrame } from '@/components/auth/AuthFrame';
import { ContactInput } from '@/components/auth/ContactInput';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { useAuth } from '@/context/AuthContext';
import { AuthError } from '@/types/auth';
import { isValidContact } from '@/utils/validation';
export default function LoginScreen() {
  const { signIn } = useAuth(); const params = useLocalSearchParams<{ success?: string }>();
  const [contact, setContact] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(false); const [seconds, setSeconds] = useState(0);
  useEffect(() => { if (!seconds) return; const id = setTimeout(() => setSeconds((s) => Math.max(0, s - 1)), 1000); return () => clearTimeout(id); }, [seconds]);
  const submit = async () => { setError(''); if (!isValidContact(contact) || !password) return setError('Ingresa un correo o teléfono válido y tu contraseña.'); setLoading(true); try { await signIn(contact, password); router.replace('/'); } catch (e) { const err = e instanceof Error ? e : new Error('No pudimos iniciar sesión.'); setError(err.message); if (e instanceof AuthError && e.code === 'TOO_MANY_ATTEMPTS') setSeconds(e.retryAfterSeconds ?? 30); } finally { setLoading(false); } };
  return <AuthFrame title="Inicia sesión" subtitle="Accede a tu cuenta para ver tu tanque y tus alertas.">{params.success === '1' && <Text style={{ color: '#047857' }}>Tu contraseña se actualizó. Ya puedes iniciar sesión.</Text>}<ContactInput value={contact} onChangeText={setContact} /><PasswordInput label="Contraseña" value={password} onChangeText={setPassword} /><Pressable onPress={() => router.push({ pathname: '/(auth)/forgot-password', params: { contact } })}><Text style={{ color: '#087FA8', fontWeight: '700' }}>¿Olvidaste tu contraseña?</Text></Pressable>{!!error && <Text accessibilityRole="alert" style={{ color: '#B91C1C' }}>{error}</Text>}<AuthButton label={loading ? 'Iniciando…' : seconds ? `Intenta de nuevo en ${seconds}s` : 'Iniciar sesión'} disabled={loading || seconds > 0} onPress={submit} />{loading && <ActivityIndicator />}<View style={{ flexDirection: 'row', justifyContent: 'center', gap: 4 }}><Text>¿Aún no tienes cuenta?</Text><Pressable onPress={() => router.push('/(auth)/register')}><Text style={{ color: '#087FA8', fontWeight: '700' }}>Crear cuenta</Text></Pressable></View><Text style={{ color: '#667085', fontSize: 12 }}>Cuenta de prueba: existente@aquasense.test · contraseña: AquaSense123</Text></AuthFrame>;
}
