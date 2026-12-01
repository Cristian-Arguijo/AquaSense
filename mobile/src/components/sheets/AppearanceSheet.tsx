import React from 'react';
import { View } from 'react-native';
import { Moon, Smartphone, Sun } from 'lucide-react-native';
import { useAquaSense } from '../../context/AquaSenseContext';
import { Caption, SectionTitle, SegmentedControl, usePalette } from '../ui/Base';
import { BottomSheet } from '../ui/Overlays';

export const AppearanceSheet: React.FC = () => {
  const p = usePalette();
  const { state, isAppearanceOpen, setAppearanceOpen, updateAppearance } = useAquaSense();
  return (
    <BottomSheet
      open={isAppearanceOpen}
      onClose={() => setAppearanceOpen(false)}
      title="Apariencia"
      subtitle="Elige cómo se ve la aplicación"
    >
      <View style={{ gap: 10, paddingBottom: 8 }}>
        <SectionTitle upper>Modo</SectionTitle>
        <SegmentedControl
          value={state.appearance.mode}
          onChange={(mode) => updateAppearance({ mode })}
          options={[
            { id: 'claro', label: 'Claro', icon: <Sun size={14} color={p.textSecondary} /> },
            { id: 'oscuro', label: 'Oscuro', icon: <Moon size={14} color={p.textSecondary} /> },
            { id: 'sistema', label: 'Sistema', icon: <Smartphone size={14} color={p.textSecondary} /> },
          ]}
        />
        <Caption>«Sistema» sigue el modo claro u oscuro de tu teléfono.</Caption>
      </View>
    </BottomSheet>
  );
};
