import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AquaSenseProvider, useAquaSense } from '@/context/AquaSenseContext';
import { AppearanceSheet } from '@/components/sheets/AppearanceSheet';
import { SimulatorSheet } from '@/components/sheets/SimulatorSheet';
import { SnackbarHost } from '@/components/ui/Overlays';
import { SensorProvider, useSensor } from '@/context/SensorContext';
import { ActivityIndicator, View } from 'react-native';
import { PipasProvider } from '@/context/PipasContext';
import { AdsProvider } from '@/context/AdsContext';
import { AdDisclosureSheet } from '@/components/sheets/AdDisclosureSheet';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { hydrateRuntimeApiBaseUrl } from '@/utils/config';
import { useBackendTankSync } from '@/services/api/useBackendTankSync';

function Shell() {
  useEffect(() => { void hydrateRuntimeApiBaseUrl(); }, []);
  const { palette, hydrated: aquaHydrated } = useAquaSense();
  const auth = useAuth();
  const sensor = useSensor();
  const backendSynced = useBackendTankSync();
  if (auth.status === 'cargando' || !backendSynced || !sensor.hydrated || !aquaHydrated) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.canvas }}><ActivityIndicator color={palette.accent} size="large" /></View>;
  return (
    <>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.canvas } }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={!auth.isAuthenticated}><Stack.Screen name="(auth)" /></Stack.Protected>
        <Stack.Protected guard={auth.isAuthenticated && (!sensor.onboardingDone || sensor.addingSensor)}>
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>
        <Stack.Protected guard={auth.isAuthenticated && !!sensor.onboardingDone}><Stack.Screen name="(tabs)" /><Stack.Screen name="tank-details" /><Stack.Screen name="pipas" /><Stack.Screen name="ads" /><Stack.Screen name="plan-plus" /></Stack.Protected>
      </Stack>
      <SimulatorSheet />
      <AppearanceSheet />
      <AdDisclosureSheet />
      <SnackbarHost bottomOffset={72} />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider><AquaSenseProvider><SensorProvider><PipasProvider><AdsProvider><Shell /></AdsProvider></PipasProvider></SensorProvider></AquaSenseProvider></AuthProvider>
    </SafeAreaProvider>
  );
}
