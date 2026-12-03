import React from 'react';
import { Text, View } from 'react-native';
import { usePalette } from '@/components/ui/Base';

/** Etiqueta obligatoria de todo anuncio. */
export const AdLabel: React.FC<{ onDark?: boolean }> = ({ onDark }) => {
  const p = usePalette();
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: onDark ? 'rgba(255,255,255,0.7)' : p.border,
        backgroundColor: onDark ? 'rgba(0,0,0,0.28)' : p.surfaceMuted,
      }}
    >
      <Text style={{ fontSize: 10.5, fontWeight: '700', letterSpacing: 0.3, color: onDark ? '#fff' : p.textSecondary }}>Anuncio</Text>
    </View>
  );
};

const initials = (name: string) =>
  name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

/** Logo del anunciante: iniciales sobre su color (aún no hay logos de imagen). */
export const AdLogo: React.FC<{ name: string; color: string; size?: number }> = ({ name, color, size = 40 }) => (
  <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ fontSize: size * 0.38, fontWeight: '800', color: '#fff' }}>{initials(name)}</Text>
  </View>
);
