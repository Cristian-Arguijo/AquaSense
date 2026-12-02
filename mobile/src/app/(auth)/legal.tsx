import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AuthButton, AuthFrame } from '@/components/auth/AuthFrame';
import { privacyNotice, termsOfUse } from '@/utils/legal';
export default function LegalScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>(); const isPrivacy = section === 'privacy';
  return <AuthFrame title={isPrivacy ? 'Aviso de privacidad' : 'Términos de uso'} subtitle="Información de Copanbyte AquaSense."><ScrollView style={{ maxHeight: 360 }}><Text style={{ color: '#475467', lineHeight: 24 }}>{isPrivacy ? privacyNotice : termsOfUse}</Text></ScrollView><View style={{ gap: 10 }}><AuthButton label="Ver Términos de uso" secondary onPress={() => router.replace({ pathname: '/(auth)/legal', params: { section: 'terms' } })} /><AuthButton label="Ver Aviso de privacidad" secondary onPress={() => router.replace({ pathname: '/(auth)/legal', params: { section: 'privacy' } })} /><AuthButton label="Volver" onPress={() => router.back()} /></View></AuthFrame>;
}
