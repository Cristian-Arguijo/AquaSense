import React from 'react';
import { Text, View } from 'react-native';
import { passwordStrength } from '@/utils/validation';
export function PasswordStrength({ value }: { value: string }) {
  const score = passwordStrength(value); const labels = ['', 'Débil', 'Media', 'Fuerte']; const colors = ['#CBD5E1', '#DC2626', '#D97706', '#059669'];
  return <View accessibilityLabel={`Fortaleza de contraseña: ${labels[score]}`} style={{ gap: 5 }}><View style={{ flexDirection: 'row', gap: 5 }}>{[1, 2, 3].map((i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 4, backgroundColor: score >= i ? colors[score] : '#DCE4EA' }} />)}</View><Text style={{ color: colors[score], fontSize: 12 }}>{value ? `${labels[score]} · Usa 8 caracteres, letras y números` : 'Usa al menos 8 caracteres, letras y números'}</Text></View>;
}
