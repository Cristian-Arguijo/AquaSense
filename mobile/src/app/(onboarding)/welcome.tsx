import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Svg, { Circle, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useAquaSense } from '@/context/AquaSenseContext';
import { useSensor } from '@/context/SensorContext';

function TankIllustration() {
  return (
    <Svg width="250" height="250" viewBox="0 0 250 250" accessibilityLabel="Tanque de agua al 75 por ciento">
      <Circle cx="125" cy="220" r="77" fill="#DDF3FC" />
      <Rect x="105" y="18" width="40" height="22" rx="7" fill="#B8E6F8" stroke="#82CDEE" strokeWidth="2" />
      <Rect x="58" y="36" width="134" height="170" rx="34" fill="#EAF8FE" stroke="#85CDEE" strokeWidth="3" />
      <Path d="M61 102 Q91 87 124 102 T189 102 L189 172 Q189 201 160 201 L90 201 Q61 201 61 172Z" fill="#38B7E6" />
      <Path d="M61 112 Q91 97 124 112 T189 112 L189 172 Q189 201 160 201 L90 201 Q61 201 61 172Z" fill="#0785C2" />
      <Path d="M62 102 Q93 87 124 102 T188 102" fill="none" stroke="#92E1F6" strokeWidth="4" />
      <Rect x="72" y="54" width="9" height="119" rx="5" fill="#FFFFFF" opacity="0.55" />
      <Circle cx="193" cy="75" r="22" fill="#FFFFFF" stroke="#D9EEF7" strokeWidth="2" />
      <Path d="m184 75 6 6 12-13" fill="none" stroke="#0785C2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <SvgText x="125" y="148" textAnchor="middle" fontSize="35" fontWeight="700" fill="#FFFFFF">75%</SvgText>
      <SvgText x="125" y="166" textAnchor="middle" fontSize="10" fontWeight="600" fill="#EAF8FE">Nivel de agua</SvgText>
    </Svg>
  );
}

export default function Welcome() {
  const { palette: p } = useAquaSense();
  const sensor = useSensor();

  const continueOnboarding = () => {
    sensor.login();
    sensor.completeWelcome();
    router.replace('/(onboarding)/has-sensor');
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.canvas, padding: 8 }}>
      <LinearGradient colors={p.bgGradient} style={{ flex: 1, borderRadius: 26, overflow: 'hidden' }}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, alignItems: 'center', paddingHorizontal: 24, paddingTop: 20, paddingBottom: 18 }}
          showsVerticalScrollIndicator={false}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
            <Image source={require('../../../assets/icon.png')} accessibilityLabel="Logo AquaSense" resizeMode="contain" style={{ width: 23, height: 23 }} />
            <Text style={{ fontSize: 15, fontWeight: '800', color: p.textPrimary }}>Copanbyte AquaSense</Text>
          </View>

          <View style={{ marginTop: 14, alignItems: 'center' }}><TankIllustration /></View>

          <Text style={{ marginTop: 2, fontSize: 24, lineHeight: 30, textAlign: 'center', fontWeight: '800', letterSpacing: -0.6, color: p.textPrimary }}>
            Tu agua, bajo control.
          </Text>
          <Text style={{ marginTop: 10, maxWidth: 320, fontSize: 16, lineHeight: 23, textAlign: 'center', color: p.textSecondary }}>
            Conoce el nivel de tus tanques, organiza tus turnos de agua y recibe alertas oportunas.
          </Text>

          <View accessibilityLabel="Página 1 de 3" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 24, marginBottom: 28 }}>
            <View style={{ width: 22, height: 8, borderRadius: 4, backgroundColor: p.accent }} />
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.border }} />
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.border }} />
          </View>

          <Pressable accessibilityRole="button" onPress={continueOnboarding} style={{ width: '100%', minHeight: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: p.accent }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 16 }}>Comenzar</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push('/login')} style={{ width: '100%', minHeight: 52, marginTop: 10, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: p.surface, borderWidth: 1.5, borderColor: p.border }}>
            <Text style={{ color: p.textPrimary, fontWeight: '700', fontSize: 15 }}>Ya tengo una cuenta</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={continueOnboarding} style={{ minHeight: 48, paddingHorizontal: 12, marginTop: 2, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: p.accent, fontWeight: '700', fontSize: 15 }}>Continuar sin cuenta</Text>
          </Pressable>

          <Text style={{ marginTop: 'auto', paddingTop: 26, textAlign: 'center', color: p.textMuted, fontSize: 12 }}>«No pierdas tu turno de agua»</Text>
        </ScrollView>
      </LinearGradient>
    </View>
  );
}
