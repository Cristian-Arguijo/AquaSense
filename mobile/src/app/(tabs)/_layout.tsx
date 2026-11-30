import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme';

const tabs = {
  index: { title: 'Inicio', glyph: '⌂' },
  alerts: { title: 'Alertas', glyph: '!' },
  history: { title: 'Historial', glyph: '◷' },
  settings: { title: 'Configuración', glyph: '⚙' },
} as const;

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => {
        const tab = tabs[route.name as keyof typeof tabs];
        return {
          headerShown: false,
          tabBarActiveTintColor: colors.teal,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabel: tab?.title,
          tabBarLabelStyle: styles.label,
          tabBarStyle: styles.bar,
          tabBarItemStyle: styles.item,
          tabBarIcon: ({ focused, color }) => (
            <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
              <Text style={[styles.icon, { color }]}>{tab?.glyph ?? '•'}</Text>
            </View>
          ),
        };
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="alerts" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { height: 68, paddingTop: 7, paddingBottom: 7, borderTopColor: colors.border, backgroundColor: colors.surface, elevation: 12 },
  item: { gap: 1 },
  label: { fontSize: 10, fontWeight: '600' },
  iconWrap: { minWidth: 46, height: 27, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  iconWrapActive: { backgroundColor: colors.tealPale },
  icon: { fontSize: 19, fontWeight: '700' },
});
