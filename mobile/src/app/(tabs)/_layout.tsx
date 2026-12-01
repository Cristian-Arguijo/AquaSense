import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Bell, Clock, Home, Settings } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAquaSense } from '@/context/AquaSenseContext';
import { NotificationBadge } from '@/components/ui/Base';

const icons = { index: Home, history: Clock, alerts: Bell, settings: Settings } as const;
const titles = { index: 'Inicio', history: 'Historial', alerts: 'Alertas', settings: 'Ajustes' } as const;

export default function TabLayout() {
  const { palette, unreadAlertsCount } = useAquaSense();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={({ route }) => {
        const key = route.name as keyof typeof icons;
        const Icon = icons[key] ?? Home;
        return {
          headerShown: false,
          tabBarActiveTintColor: palette.accent,
          tabBarInactiveTintColor: palette.textMuted,
          tabBarLabel: titles[key],
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600', lineHeight: 14, marginTop: 2 },
          tabBarItemStyle: { justifyContent: 'center' },
          tabBarStyle: {
            height: 72 + insets.bottom,
            paddingTop: 6,
            paddingBottom: Math.max(insets.bottom, 6),
            backgroundColor: palette.tabBar,
            borderTopColor: palette.border,
            borderTopWidth: StyleSheet.hairlineWidth,
            elevation: 0,
          },
          tabBarIcon: ({ focused, color }) => (
            <View>
              <Icon size={20} color={color} strokeWidth={focused ? 2.2 : 1.8} />
              {key === 'alerts' && (
                <NotificationBadge count={unreadAlertsCount} style={{ position: 'absolute', right: -9, top: -6 }} />
              )}
            </View>
          ),
        };
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="alerts" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
