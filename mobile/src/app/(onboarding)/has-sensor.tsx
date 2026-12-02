import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useRouter } from 'expo-router';
import { ArrowLeft, Link2, Wifi, WifiOff } from 'lucide-react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { useAquaSense } from '@/context/AquaSenseContext';
import { useSensor } from '@/context/SensorContext';
import { OnboardingProgress } from '@/components/onboarding/OnboardingProgress';

function SensorIllustration() {
  const { palette: p } = useAquaSense();
  return (
    <Svg width="100%" height="220" viewBox="0 0 340 220" accessibilityLabel="Ilustración de un tanque de agua y un sensor AquaSense">
      <Circle cx="170" cy="112" r="96" fill={p.accentSoft} opacity="0.75" />
      <Ellipse cx="165" cy="196" rx="119" ry="9" fill="#DDF3FC" opacity="0.85" />
      <Rect x="126" y="23" width="34" height="17" rx="5" fill={p.waterTop} stroke={p.accent} strokeWidth="2" />
      <Rect x="91" y="35" width="105" height="133" rx="25" fill={p.surfaceMuted} stroke={p.accent} strokeWidth="2" />
      <Path d="M94 82 Q117 69 143 82 T193 82 L193 144 Q193 165 173 165 L114 165 Q94 165 94 144Z" fill={p.waterTop} />
      <Path d="M94 92 Q117 81 143 92 T193 92 L193 144 Q193 165 173 165 L114 165 Q94 165 94 144Z" fill={p.waterMid} opacity="0.88" />
      <Path d="M95 82 Q119 69 143 82 T192 82" fill="none" stroke="#C7F2FF" strokeWidth="3" />
      <Rect x="103" y="48" width="8" height="91" rx="4" fill="#FFFFFF" opacity="0.5" />
      <Path d="M171 54h16M168 69h18" stroke={p.waterTop} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      <Path d="M226 82q16-15 32 0M231 89q11-10 22 0M238 97q4-4 8 0" fill="none" stroke={p.accent} strokeWidth="4" strokeLinecap="round" />
      <Rect x="207" y="100" width="48" height="63" rx="12" fill={p.surface} stroke="#9FCDE3" strokeWidth="2" />
      <Path d="M231 111c-5 7-8 11-8 15a8 8 0 0 0 16 0c0-4-3-8-8-15Z" fill={p.waterTop} stroke={p.accent} strokeWidth="1.5" />
      <Circle cx="231" cy="153" r="3" fill="#22C55E" />
    </Svg>
  );
}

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

        <View style={{ marginTop: 8, marginHorizontal: -4 }}><SensorIllustration /></View>

        <Text style={{ marginTop: 2, fontSize: 27, lineHeight: 32, fontWeight: '800', letterSpacing: -0.6, color: p.textPrimary }}>
          ¿Ya tienes un sensor AquaSense?
        </Text>
        <Text style={{ marginTop: 8, fontSize: 16, lineHeight: 23, color: p.textSecondary }}>
          Vincúlalo para comenzar a monitorear tu tanque.
        </Text>

        <View style={{ marginTop: 20, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, borderWidth: 1, borderColor: p.accentSoft, backgroundColor: p.surfaceMuted, paddingHorizontal: 14, paddingVertical: 12 }}>
          <Wifi size={25} color={p.accent} />
          <Text style={{ flex: 1, fontSize: 14, lineHeight: 20, color: p.textPrimary }}>
            Ten tu sensor y la clave de la red WiFi de tu casa a mano.
          </Text>
        </View>

        <Pressable accessibilityRole="button" onPress={() => { setStep('tank-setup'); router.push('/(onboarding)/tank-setup'); }} style={{ minHeight: 52, marginTop: 22, borderRadius: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: p.accent }}>
          <Link2 size={21} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '800' }}>Sí, ya tengo mi sensor</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => { setStep('buy-sensor'); router.push('/(onboarding)/buy-sensor'); }} style={{ minHeight: 50, marginTop: 12, borderRadius: 17, borderWidth: 1.5, borderColor: p.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: p.surface }}>
          <WifiOff size={20} color={p.textMuted} />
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
