import { Text } from 'react-native'; import { router } from 'expo-router';
import { OnboardingFrame, OnboardButton, OnboardCard } from '@/components/onboarding/OnboardingFrame'; import { useAquaSense } from '@/context/AquaSenseContext'; import { useSensor } from '@/context/SensorContext';
export default function HasSensor() { const { palette: p } = useAquaSense(); const { setStep } = useSensor(); return <OnboardingFrame title="¿Ya tienes un sensor AquaSense?" subtitle="Vincúlalo para comenzar a monitorear tu tanque." step="Paso 2 de 5">
  <OnboardCard><Text style={{ color: p.textSecondary, lineHeight: 21 }}>Ten tu sensor y la clave de la red WiFi de tu casa a mano.</Text></OnboardCard>
  <OnboardButton label="Sí, ya tengo mi sensor" onPress={() => { setStep('tank-setup'); router.push('/(onboarding)/tank-setup'); }} /><OnboardButton label="No, todavía no" secondary onPress={() => { setStep('buy-sensor'); router.push('/(onboarding)/buy-sensor'); }} />
</OnboardingFrame>; }
