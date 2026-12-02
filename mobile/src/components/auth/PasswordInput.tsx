import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AuthField } from './AuthFrame';
export function PasswordInput({ label, value, onChangeText, autoComplete = 'current-password' }: { label: string; value: string; onChangeText: (value: string) => void; autoComplete?: 'current-password' | 'new-password' }) {
  const [visible, setVisible] = useState(false);
  return <View><AuthField label={label} value={value} onChangeText={onChangeText} secureTextEntry={!visible} autoComplete={autoComplete} textContentType={autoComplete === 'new-password' ? 'newPassword' : 'password'} autoCapitalize="none" /><Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onPress={() => setVisible((v) => !v)} style={{ position: 'absolute', right: 12, bottom: 0, minHeight: 50, justifyContent: 'center' }}><Text style={{ color: '#087FA8', fontWeight: '700' }}>{visible ? 'Ocultar' : 'Mostrar'}</Text></Pressable></View>;
}
