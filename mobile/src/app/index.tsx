import { Redirect } from 'expo-router';
import { useSensor } from '@/context/SensorContext';
export default function IndexRoute() {
  const state = useSensor();
  if (!state.authenticated) return <Redirect href="/login" />;
  if (state.sensorVinculado) return <Redirect href="/(tabs)" />;
  return <Redirect href={state.sawWelcome ? '/(onboarding)/has-sensor' : '/(onboarding)/welcome'} />;
}
