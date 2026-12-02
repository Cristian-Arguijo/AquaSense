import React from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useAquaSense } from '@/context/AquaSenseContext';
import { Card, PrimaryButton, SecondaryButton } from '@/components/ui/Base';
import { OnboardingProgress } from '@/components/onboarding/OnboardingProgress';

export function OnboardingFrame({ title, subtitle, step, children, back = true }: React.PropsWithChildren<{ title: string; subtitle?: string; step?: string; back?: boolean }>) {
  const { palette: p } = useAquaSense(); const router = useRouter();
  const progress = step?.match(/Paso\s+(\d+)\s+de\s+(\d+)/i);
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.canvas }}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, padding: 22, gap: 18 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
      {back && <Pressable accessibilityRole="button" accessibilityLabel="Regresar" onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/(onboarding)/tank-setup'); }} style={{ padding: 10, marginLeft: -10 }}><ArrowLeft size={21} color={p.accent} /></Pressable>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: back ? 4 : 0 }}>
        <Image source={require('../../../assets/icon.png')} accessibilityLabel="Logo de AquaSense" resizeMode="contain" style={{ width: 25, height: 25 }} />
        <Text style={{ color: p.textPrimary, fontWeight: '800', fontSize: 16 }}>Copanbyte AquaSense</Text>
      </View>
      {!!step && <Text style={{ marginLeft: 'auto', fontSize: 12, color: p.textMuted }}>{step}</Text>}
    </View>
    {progress && <OnboardingProgress currentStep={Number(progress[1])} totalSteps={Number(progress[2])} />}
    <View style={{ gap: 8 }}><Text style={{ fontSize: 27, fontWeight: '800', letterSpacing: -0.5, color: p.textPrimary }}>{title}</Text>{!!subtitle && <Text style={{ fontSize: 15, lineHeight: 22, color: p.textSecondary }}>{subtitle}</Text>}</View>
    {children}
    <Text style={{ marginTop: 'auto', textAlign: 'center', color: p.textMuted, fontSize: 12 }}>«No pierdas tu turno de agua»</Text>
  </ScrollView></SafeAreaView>;
}

export function OnboardButton({ label, onPress, secondary = false, disabled = false }: { label: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  const style = { minHeight: 54, borderRadius: 16 };
  return secondary
    ? <SecondaryButton label={label} onPress={onPress} disabled={disabled} style={style} />
    : <PrimaryButton label={label} onPress={onPress} disabled={disabled} style={style} />;
}
export function OnboardCard({ children }: React.PropsWithChildren) { return <Card style={{ padding: 18, gap: 12 }}>{children}</Card>; }
