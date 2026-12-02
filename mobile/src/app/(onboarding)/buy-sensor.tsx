import { Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useRouter } from 'expo-router';
import { ArrowLeft, PackageCheck, Wrench } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { useAquaSense } from '@/context/AquaSenseContext';
import { useSensor } from '@/context/SensorContext';
import { OnboardingProgress } from '@/components/onboarding/OnboardingProgress';
import { SENSOR_PURCHASE_URL } from '@/utils/config';
import { useAuth } from '@/context/AuthContext';

export default function BuySensor() {
  const { palette: p } = useAquaSense();
  const { setStep } = useSensor();
  const { signOut } = useAuth();
  const navigation = useRouter();

  const goBack = () => {
    if (navigation.canGoBack()) navigation.back();
    else navigation.replace('/(onboarding)/has-sensor');
  };

  const continueToTankSetup = () => {
    setStep('tank-setup');
    router.push('/(onboarding)/tank-setup');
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

        <Image
          source={require('../../../assets/aquasense-kit-illustration.png')}
          accessibilityLabel="Kit AquaSense con sensores y caja del producto"
          resizeMode="contain"
          style={{ width: '100%', height: 190, marginTop: 2, marginBottom: 4 }}
        />

        <Text style={{ fontSize: 26, lineHeight: 32, fontWeight: '800', letterSpacing: -0.5, color: p.textPrimary }}>
          Consigue tu kit AquaSense
        </Text>
        <Text style={{ marginTop: 8, fontSize: 14, lineHeight: 21, color: p.textSecondary }}>
          Monitorea automáticamente el nivel de tu tanque y recibe información sobre tu disponibilidad de agua.
        </Text>

        <View style={{ marginTop: 16, borderRadius: 16, borderWidth: 1, borderColor: p.border, backgroundColor: p.surface, paddingHorizontal: 14 }}>
          <View style={{ minHeight: 59, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <PackageCheck size={19} color={p.accent} />
            <Text style={{ flex: 1, fontSize: 13, lineHeight: 19, color: p.textPrimary }}>
              Sensor de nivel y módulo de comunicación.
            </Text>
          </View>
          <View style={{ height: 1, backgroundColor: p.border }} />
          <View style={{ minHeight: 59, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Wrench size={19} color={p.accent} />
            <Text style={{ flex: 1, fontSize: 13, lineHeight: 19, color: p.textPrimary }}>
              Coordinación del servicio de instalación.
            </Text>
          </View>
        </View>

        <Pressable accessibilityRole="button" onPress={() => void Linking.openURL(SENSOR_PURCHASE_URL)} style={{ minHeight: 50, marginTop: 14, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: p.accent }}>
          <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>Comprar mi kit</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={continueToTankSetup} style={{ minHeight: 48, marginTop: 10, borderRadius: 15, borderWidth: 1, borderColor: p.border, alignItems: 'center', justifyContent: 'center', backgroundColor: p.surface }}>
          <Text style={{ color: p.textPrimary, fontSize: 14, fontWeight: '600' }}>Ya tengo mi sensor</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={continueToTankSetup} style={{ minHeight: 44, marginTop: 2, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: p.accent, fontSize: 13, fontWeight: '700' }}>Continuar sin sensor</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => { void signOut().then(() => router.replace('/')); }} style={{ minHeight: 42, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: p.textMuted, fontSize: 13, fontWeight: '700' }}>Cerrar sesión</Text>
        </Pressable>

        <View style={{ height: 56, marginTop: 'auto', alignItems: 'center', justifyContent: 'flex-end' }}>
          <Svg width="120%" height="56" viewBox="0 0 400 56" preserveAspectRatio="none" style={{ position: 'absolute', bottom: 0 }}>
            <Path d="M0 20 Q65 -3 130 20 T260 20 T400 20 V56 H0Z" fill={p.accentSoft} opacity="0.75" />
            <Path d="M0 34 Q70 11 140 34 T280 34 T420 34 V56 H0Z" fill={p.surfaceMuted} opacity="0.9" />
          </Svg>
          <Text style={{ marginBottom: 15, color: p.textMuted, fontSize: 12 }}>«No pierdas tu turno de agua»</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
