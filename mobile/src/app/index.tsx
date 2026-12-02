import { Image, Text, View } from 'react-native';
import { router, Redirect } from 'expo-router';
import { useAquaSense } from '@/context/AquaSenseContext';
import { useAuth } from '@/context/AuthContext';
import { useSensor } from '@/context/SensorContext';
import { AuthButton } from '@/components/auth/AuthFrame';
export default function WelcomeRoute() {
  const { palette: p } = useAquaSense(); const auth = useAuth(); const sensor = useSensor();
  if (auth.status === 'cargando' || !sensor.hydrated) return null;
  if (auth.isAuthenticated) return <Redirect href={sensor.sensorVinculado ? '/(tabs)' : sensor.sawWelcome ? '/(onboarding)/has-sensor' : '/(onboarding)/welcome'} />;
  return <View style={{ flex: 1, backgroundColor: p.canvas, justifyContent: 'center', padding: 24, gap: 18 }}><View style={{ alignItems: 'center', gap: 12, marginBottom: 12 }}><Image source={require('../../assets/icon.png')} style={{ width: 90, height: 90 }} resizeMode="contain" /><Text style={{ fontSize: 25, fontWeight: '800', color: p.textPrimary }}>Copanbyte AquaSense</Text><Text style={{ color: p.textSecondary, fontSize: 16 }}>No pierdas tu turno de agua</Text></View><AuthButton label="Iniciar sesión" onPress={() => router.push('/(auth)/login')} /><AuthButton label="Crear cuenta" secondary onPress={() => router.push('/(auth)/register')} /></View>;
}
