import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AquaSenseProvider, useAquaSense } from '@/context/AquaSenseContext';
import { AppearanceSheet } from '@/components/sheets/AppearanceSheet';
import { SimulatorSheet } from '@/components/sheets/SimulatorSheet';
import { SnackbarHost } from '@/components/ui/Overlays';

function Shell() {
  const { palette } = useAquaSense();
  return (
    <>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.canvas } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="tank-details" />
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
        <Shell />
      </AquaSenseProvider>
    </SafeAreaProvider>
  );
}
