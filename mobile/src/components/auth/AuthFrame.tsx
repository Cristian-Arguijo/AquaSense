import React from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useAquaSense } from '@/context/AquaSenseContext';
export function AuthFrame({ title, subtitle, children }: React.PropsWithChildren<{ title: string; subtitle: string }>) {
  const { palette: p } = useAquaSense();
  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: p.canvas }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, paddingVertical: 32 }}><View style={{ width: '100%', maxWidth: 460, alignSelf: 'center', gap: 16 }}><View style={{ alignItems: 'center', gap: 8, marginBottom: 8 }}><Image source={require('../../../assets/icon.png')} style={{ width: 52, height: 52 }} resizeMode="contain" /><Text style={{ fontSize: 17, fontWeight: '800', color: p.textPrimary }}>Copanbyte AquaSense</Text></View><View style={{ gap: 5 }}><Text style={{ fontSize: 27, fontWeight: '800', color: p.textPrimary }}>{title}</Text><Text style={{ fontSize: 15, lineHeight: 22, color: p.textSecondary }}>{subtitle}</Text></View>{children}</View></ScrollView></KeyboardAvoidingView>;
}
export function AuthField({ label, ...props }: React.ComponentProps<typeof TextInput> & { label: string }) {
  const { palette: p } = useAquaSense();
  return <View style={{ gap: 6 }}><Text style={{ fontSize: 13, fontWeight: '700', color: p.textSecondary }}>{label}</Text><TextInput placeholderTextColor={p.textMuted} autoCapitalize="none" style={{ minHeight: 50, borderRadius: 14, borderWidth: 1, borderColor: p.border, backgroundColor: p.surface, paddingHorizontal: 14, color: p.textPrimary, fontSize: 15 }} {...props} /></View>;
}
export function AuthButton({ label, onPress, disabled, secondary }: { label: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) {
  const { palette: p } = useAquaSense();
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={{ minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: secondary ? p.surface : p.accent, borderWidth: secondary ? 1 : 0, borderColor: p.border, opacity: disabled ? 0.6 : 1 }}><Text style={{ color: secondary ? p.textPrimary : '#FFFFFF', fontWeight: '800', fontSize: 15 }}>{label}</Text></Pressable>;
}
