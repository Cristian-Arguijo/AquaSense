import { Text, View } from 'react-native';
import { Droplets, Radio } from 'lucide-react-native';
import { OnboardingFrame, OnboardButton, OnboardCard } from '@/components/onboarding/OnboardingFrame';
import { useAquaSense } from '@/context/AquaSenseContext';
import { useSensor } from '@/context/SensorContext';
import { router } from 'expo-router';
export default function Welcome() { const { palette: p } = useAquaSense(); const sensor = useSensor(); return <OnboardingFrame back={false} title="Agua bajo control" subtitle="Para usar Copanbyte AquaSense necesitas un sensor AquaSense instalado en tu tanque o cisterna." step="Paso 1 de 5">
  <OnboardCard><View style={{ alignItems: 'center', padding: 12 }}><Droplets size={56} color={p.accent} /></View><Text style={{ color: p.textPrimary, fontSize: 16, fontWeight: '700' }}>Tu tanque, siempre a la vista</Text><Text style={{ color: p.textSecondary, lineHeight: 21 }}>El sensor mide el nivel de agua y envía los datos a esta app para mostrar litros, días de reserva y alertas.</Text><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Radio size={18} color={p.accent} /><Text style={{ color: p.textSecondary }}>Necesitas un sensor AquaSense vinculado.</Text></View></OnboardCard>
  <OnboardButton label="Continuar" onPress={() => { sensor.completeWelcome(); router.push('/(onboarding)/has-sensor'); }} />
</OnboardingFrame>; }

