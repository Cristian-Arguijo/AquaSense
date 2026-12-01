import React from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Bell, Palette } from 'lucide-react-native';
import { useAquaSense } from '../../context/AquaSenseContext';
import { NotificationBadge, usePalette } from '../ui/Base';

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
  const { setAppearanceOpen, unreadAlertsCount } = useAquaSense();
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
      <View style={{ flexDirection: 'row', gap: 4 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cambiar apariencia y fondo"
          onPress={() => setAppearanceOpen(true)}
          style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
        >
          <Palette size={18} color={p.textSecondary} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unreadAlertsCount > 0 ? `Notificaciones, ${unreadAlertsCount} pendientes` : 'Notificaciones'}
          onPress={() => router.navigate('/alerts')}
          style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
        >
          <Bell size={19} color={p.textPrimary} />
          <NotificationBadge count={unreadAlertsCount} style={{ position: 'absolute', right: 2, top: 2 }} />
        </Pressable>
      </View>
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
