import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Moon, Smartphone, Sun } from 'lucide-react-native';
import { useAquaSense } from '../../context/AquaSenseContext';
import type { AccentTheme, BackgroundTheme } from '../../types/aquasense';
import { Caption, SectionTitle, SegmentedControl, usePalette } from '../ui/Base';
import { BottomSheet } from '../ui/Overlays';

const BACKGROUNDS: {
  id: BackgroundTheme;
  label: string;
  subtitle: string;
  light: [string, string, string];
  dark: [string, string, string];
}[] = [
  { id: 'aqua', label: 'Brisa Aqua', subtitle: 'Agua serena', light: ['#BAE6FD', '#E2F0FB', '#F4F8FC'], dark: ['#0C4A6E', '#0A192B', '#070D17'] },
  { id: 'atardecer', label: 'Atardecer', subtitle: 'Cálido y suave', light: ['#BFDDF5', '#EADFCB', '#F4EFE8'], dark: ['#0F2744', '#2B2133', '#0E121D'] },
  { id: 'oceano', label: 'Océano', subtitle: 'Turquesa marino', light: ['#BAE6FD', '#CCFBF1', '#EFF7FA'], dark: ['#082F49', '#0F3A3D', '#06131C'] },
  { id: 'minimal', label: 'Blanco / Puro', subtitle: 'Fondo limpio', light: ['#F8FAFC', '#EEF2F7', '#EEF2F7'], dark: ['#0F172A', '#090F1A', '#090F1A'] },
];

const ACCENTS: { id: AccentTheme; label: string; swatch: string }[] = [
  { id: 'azul', label: 'Océano', swatch: '#006DAD' },
  { id: 'turquesa', label: 'Turquesa', swatch: '#0D9488' },
  { id: 'indigo', label: 'Profundo', swatch: '#1D4ED8' },
];

export const AppearanceSheet: React.FC = () => {
  const p = usePalette();
  const { state, isAppearanceOpen, setAppearanceOpen, updateAppearance, isDarkActive } = useAquaSense();
  const { appearance } = state;
  return (
    <BottomSheet
      open={isAppearanceOpen}
      onClose={() => setAppearanceOpen(false)}
      title="Apariencia y fondos"
      subtitle="Personalización visual"
    >
      <View style={{ gap: 20, paddingBottom: 8 }}>
        <View style={{ gap: 10 }}>
          <SectionTitle upper>Modo</SectionTitle>
          <SegmentedControl
            value={appearance.mode}
            onChange={(mode) => updateAppearance({ mode })}
            options={[
              { id: 'claro', label: 'Claro', icon: <Sun size={14} color={p.textSecondary} /> },
              { id: 'oscuro', label: 'Oscuro', icon: <Moon size={14} color={p.textSecondary} /> },
              { id: 'sistema', label: 'Sistema', icon: <Smartphone size={14} color={p.textSecondary} /> },
            ]}
          />
        </View>

        <View style={{ gap: 10 }}>
          <SectionTitle upper>Fondo</SectionTitle>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {BACKGROUNDS.map((bg) => {
              const active = (appearance.background ?? 'aqua') === bg.id;
              return (
                <Pressable
                  key={bg.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => updateAppearance({ background: bg.id })}
                  style={{ width: '48%', borderRadius: 16, borderWidth: active ? 2 : 0.5, borderColor: active ? p.accent : p.border, overflow: 'hidden' }}
                >
                  <LinearGradient colors={isDarkActive ? bg.dark : bg.light} style={{ height: 64 }}>
                    {active && (
                      <View style={{ position: 'absolute', right: 8, top: 8, width: 20, height: 20, borderRadius: 10, backgroundColor: p.accent, alignItems: 'center', justifyContent: 'center' }}>
                        <Check size={12} color="#fff" strokeWidth={3} />
                      </View>
                    )}
                  </LinearGradient>
                  <View style={{ padding: 10, backgroundColor: p.surface }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: p.textPrimary }}>{bg.label}</Text>
                    <Caption>{bg.subtitle}</Caption>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <SectionTitle upper>Color de acento</SectionTitle>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {ACCENTS.map((a) => {
              const active = appearance.accent === a.id;
              return (
                <Pressable
                  key={a.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => updateAppearance({ accent: a.id })}
                  style={{ flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 16, borderWidth: active ? 2 : 0.5, borderColor: active ? a.swatch : p.border, backgroundColor: p.surface }}
                >
                  <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: a.swatch, alignItems: 'center', justifyContent: 'center' }}>
                    {active && <Check size={14} color="#fff" strokeWidth={3} />}
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: p.textPrimary }}>{a.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </BottomSheet>
  );
};
