import React from 'react';
import { Text, View } from 'react-native';
import { Divider, usePalette } from './Base';

/** Lista de pares etiqueta / valor (equivalente a <dl>) */
export const DetailList: React.FC<{
  rows: { label: string; value: string; strong?: boolean }[];
  muted?: boolean;
}> = ({ rows, muted = true }) => {
  const p = usePalette();
  return (
    <View
      style={{
        borderRadius: 16,
        borderWidth: 0.5,
        borderColor: p.border,
        backgroundColor: muted ? p.surfaceMuted : 'transparent',
        paddingHorizontal: 16,
      }}
    >
      {rows.map((r, i) => (
        <View key={r.label}>
          {i > 0 && <Divider />}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 12 }}>
            <Text style={{ fontSize: 14, color: p.textMuted }}>{r.label}</Text>
            <Text style={{ flexShrink: 1, textAlign: 'right', fontSize: 14, fontWeight: r.strong ? '700' : '600', color: p.textPrimary }}>
              {r.value}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
};
