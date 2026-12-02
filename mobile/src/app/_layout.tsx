import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AquaSenseProvider, useAquaSense } from '@/context/AquaSenseContext';
import { AppearanceSheet } from '@/components/sheets/AppearanceSheet';
import { SimulatorSheet } from '@/components/sheets/SimulatorSheet';
import { SnackbarHost } from '@/components/ui/Overlays';
import { SensorProvider, useSensor } from '@/context/SensorContext';
import { ActivityIndicator, View } from 'react-native';
import { PipasProvider } from '@/context/PipasContext';

function Shell() {
  const { palette, hydrated: aquaHydrated } = useAquaSense();
  const sensor = useSensor();
  if (!sensor.hydrated || !aquaHydrated) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.canvas }}><ActivityIndicator color={palette.accent} size="large" /></View>;
  return (
    <>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.canvas } }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={!sensor.authenticated}><Stack.Screen name="login" /><Stack.Screen name="register" /></Stack.Protected>
        <Stack.Screen name="(onboarding)/welcome" />
        <Stack.Protected guard={sensor.authenticated && (!sensor.sensorVinculado || sensor.addingSensor)}>
          <Stack.Screen name="(onboarding)/has-sensor" />
          <Stack.Screen name="(onboarding)/buy-sensor" />
          <Stack.Screen name="(onboarding)/tank-setup" />
          <Stack.Screen name="(onboarding)/scan-qr" />
          <Stack.Screen name="(onboarding)/wifi" />
          <Stack.Screen name="(onboarding)/verify" />
        </Stack.Protected>
        <Stack.Protected guard={sensor.authenticated && sensor.sensorVinculado}><Stack.Screen name="(tabs)" /><Stack.Screen name="tank-details" /></Stack.Protected>
        <Stack.Protected guard={sensor.authenticated && sensor.sensorVinculado}><Stack.Screen name="pipas" /></Stack.Protected>
      </Stack>
      <SimulatorSheet />
      <AppearanceSheet />
      <SnackbarHost bottomOffset={72} />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AquaSenseProvider>
        <SensorProvider><PipasProvider><Shell /></PipasProvider></SensorProvider>
      </AquaSenseProvider>
    </SafeAreaProvider>
  );
}
