import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { useAquaSense } from '@/context/AquaSenseContext';
import { useSensor } from '@/context/SensorContext';
import { OnboardingProgress } from '@/components/onboarding/OnboardingProgress';

export default function HasSensor() {
  const { palette: p } = useAquaSense();
  const { setStep } = useSensor();
  const navigation = useRouter();

  const goBack = () => {
    if (navigation.canGoBack()) navigation.back();
    else navigation.replace('/(onboarding)/welcome');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.canvas }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 22, paddingTop: 8, paddingBottom: 0 }} showsVerticalScrollIndicator={false}>
        <View style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Regresar" onPress={goBack} hitSlop={8} style={{ paddingRight: 12, paddingVertical: 8 }}>
            <ArrowLeft size={22} color={p.accent} />
          </Pressable>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <Image source={require('../../../assets/icon.png')} accessibilityLabel="Logo AquaSense" resizeMode="contain" style={{ width: 24, height: 24 }} />
            <Text numberOfLines={1} style={{ color: p.textPrimary, fontWeight: '800', fontSize: 15 }}>Copanbyte AquaSense</Text>
          </View>
          <View style={{ borderRadius: 20, backgroundColor: p.accentSoft, paddingHorizontal: 11, paddingVertical: 6 }}>
            <Text style={{ color: p.accent, fontSize: 12, fontWeight: '700' }}>Paso 2 de 5</Text>
          </View>
        </View>

        <View style={{ marginTop: 10 }}><OnboardingProgress currentStep={2} /></View>

        <View style={{ marginTop: 8, marginHorizontal: -4, alignItems: 'center' }}>
          <Image source={require('../../../assets/sensor-tank-illustration.png')} accessibilityLabel="Tanque de agua AquaSense con sensor y conexión WiFi" resizeMode="contain" style={{ width: '100%', height: 220 }} />
        </View>

        <Text style={{ marginTop: 2, fontSize: 27, lineHeight: 32, fontWeight: '800', letterSpacing: -0.6, color: p.textPrimary }}>
          ¿Ya tienes un sensor AquaSense?
        </Text>
        <Text style={{ marginTop: 8, fontSize: 16, lineHeight: 23, color: p.textSecondary }}>
          Vincúlalo para comenzar a monitorear tu tanque.
        </Text>

        <View style={{ marginTop: 20, borderRadius: 14, borderWidth: 1, borderColor: p.accentSoft, backgroundColor: p.surfaceMuted, paddingHorizontal: 14, paddingVertical: 12 }}>
          <Text style={{ fontSize: 14, lineHeight: 20, color: p.textPrimary }}>
            Ten tu sensor y la clave de la red WiFi de tu casa a mano.
          </Text>
        </View>

        <Pressable accessibilityRole="button" onPress={() => { setStep('tank-setup'); router.push('/(onboarding)/tank-setup'); }} style={{ minHeight: 52, marginTop: 22, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: p.accent }}>
          <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '800' }}>Sí, ya tengo mi sensor</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => { setStep('buy-sensor'); router.push('/(onboarding)/buy-sensor'); }} style={{ minHeight: 50, marginTop: 12, borderRadius: 17, borderWidth: 1.5, borderColor: p.border, alignItems: 'center', justifyContent: 'center', backgroundColor: p.surface }}>
          <Text style={{ color: p.textPrimary, fontSize: 15, fontWeight: '700' }}>No, todavía no</Text>
        </Pressable>

        <View style={{ height: 52, marginTop: 'auto', justifyContent: 'flex-end', alignItems: 'center' }}>
          <Svg width="120%" height="50" viewBox="0 0 400 50" preserveAspectRatio="none" style={{ position: 'absolute', bottom: 0 }}>
            <Path d="M0 18 Q65 -4 130 18 T260 18 T400 18 V50 H0Z" fill={p.accentSoft} opacity="0.8" />
            <Path d="M0 30 Q70 8 140 30 T280 30 T420 30 V50 H0Z" fill={p.surfaceMuted} opacity="0.9" />
          </Svg>
          <Text style={{ marginBottom: 15, color: p.textMuted, fontSize: 12 }}>«No pierdas tu turno de agua»</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
