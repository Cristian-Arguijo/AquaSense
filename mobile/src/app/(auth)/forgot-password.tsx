import React, { useState } from 'react';
import { Text, Pressable } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AuthButton, AuthFrame } from '@/components/auth/AuthFrame';
import { ContactInput } from '@/components/auth/ContactInput';
import { useAuth } from '@/context/AuthContext';
import { isValidContact } from '@/utils/validation';
export default function ForgotPasswordScreen() {
  const params = useLocalSearchParams<{ contact?: string }>(); const { requestPasswordReset } = useAuth();
  const [contact, setContact] = useState(params.contact ?? ''); const [message, setMessage] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  const submit = async () => { setError(''); if (!isValidContact(contact)) return setError('Ingresa un correo válido o teléfono hondureño de 8 dígitos.'); setLoading(true); try { await requestPasswordReset(contact); setMessage('Si existe una cuenta con ese dato, te enviamos un código.'); } catch (e) { setError(e instanceof Error ? e.message : 'No pudimos procesar la solicitud.'); } finally { setLoading(false); } };
  return <AuthFrame title="Recupera tu contraseña" subtitle="Te enviaremos un código para crear una contraseña nueva."><ContactInput value={contact} onChangeText={setContact} />{!!error && <Text style={{ color: '#B91C1C' }}>{error}</Text>}{!!message && <Text style={{ color: '#047857', lineHeight: 22 }}>{message}</Text>}<AuthButton label={loading ? 'Enviando…' : 'Enviar código'} disabled={loading} onPress={submit} />{!!message && <AuthButton label="Ingresar código" secondary onPress={() => router.push({ pathname: '/(auth)/reset-password', params: { contact } })} />}<Pressable onPress={() => router.replace('/(auth)/login')}><Text style={{ color: '#087FA8', textAlign: 'center' }}>Volver a iniciar sesión</Text></Pressable></AuthFrame>;
}
