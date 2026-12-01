import React from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Wifi, WifiOff } from 'lucide-react-native';
import { useAquaSense } from '../../context/AquaSenseContext';
import { formatRelativeTime } from '../../utils/formatters';
import { usePalette } from '../ui/Base';

/** Fondo atmosférico del tema (degradado + resplandor) */
export const Backdrop: React.FC = () => {
  const p = usePalette();
  return (
    <>
      <LinearGradient
        colors={p.bgGradient}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[p.bgGlow, 'rgba(0,0,0,0)']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 260 }}
      />
    </>
  );
};

export const AppHeader: React.FC = () => {
  const p = usePalette();
  const router = useRouter();
  const { activeTank, setSimulatorOpen } = useAquaSense();
  const offline = activeTank.tankState.sensorStatus === 'sin_conexion';
  const lastReadingAt = activeTank.tankState.lastReadingAt;
  return (
    <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ir al inicio"
        onPress={() => router.navigate('/')}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: pressed ? 0.8 : 1 })}
      >
        {/* Logo oficial (assets/icon.png): se recorta el margen blanco del PNG */}
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFFFFF', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          <Image
            source={require('../../../assets/icon.png')}
            accessibilityLabel="Logo de AquaSense"
            style={{ width: 50, height: 50 }}
            resizeMode="contain"
          />
        </View>
        <View>
          <Text style={{ fontSize: 15, fontWeight: '700', letterSpacing: -0.2, color: p.textPrimary }}>AquaSense</Text>
          <Text style={{ fontSize: 11, fontWeight: '500', color: p.textMuted }}>by Copanbyte</Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sensor ${offline ? 'sin conexión' : 'en línea'}, ${formatRelativeTime(lastReadingAt)}`}
        onPress={() => setSimulatorOpen(true)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: 12,
          paddingVertical: 7,
          borderRadius: 20,
          backgroundColor: offline ? 'rgba(245,158,11,0.16)' : 'rgba(16,185,129,0.14)',
          opacity: pressed ? 0.75 : 1,
        })}
      >
        {offline ? <WifiOff size={14} color="#D97706" /> : <Wifi size={14} color="#059669" />}
        <View>
          <Text style={{ fontSize: 11, fontWeight: '700', color: offline ? '#B45309' : p.isDark ? '#34D399' : '#047857' }}>
            {offline ? 'Sin conexión' : 'Sensor en línea'}
          </Text>
          <Text style={{ fontSize: 10, color: p.textMuted }}>{formatRelativeTime(lastReadingAt)}</Text>
        </View>
      </Pressable>
    </View>
  );
};

/** Pantalla con fondo, cabecera de marca y scroll */
export const Screen: React.FC<{ children: React.ReactNode; header?: boolean; gap?: number }> = ({
  children,
  header = true,
  gap = 16,
}) => {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: p.canvas }}>
      <Backdrop />
      <View style={{ paddingTop: insets.top }}>{header ? <AppHeader /> : null}</View>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: 32, gap, width: '100%', maxWidth: 600, alignSelf: 'center' }}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </View>
  );
};
