import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/theme';

interface PageProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function Page({ title, subtitle, children }: PageProps) {
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.heading}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}><Text style={styles.brandDrop}>◆</Text></View>
          <Text style={styles.brand}>COPANBYTE <Text style={styles.brandAccent}>AQUASENSE</Text></Text>
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      {children}
      <Text style={styles.demoNote}>Datos de demostración · Sin conexión a sensores</Text>
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <Text style={styles.eyebrow}>{children}</Text>;
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: 28, gap: spacing.md, alignSelf: 'center', width: '100%', maxWidth: 620 },
  heading: { gap: 5, marginBottom: 4 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  brandMark: { width: 26, height: 26, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.teal },
  brandDrop: { color: '#FFFFFF', fontSize: 12 },
  brand: { color: colors.ink, fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  brandAccent: { color: colors.teal },
  title: { color: colors.ink, fontSize: 27, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  card: { padding: spacing.md, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 12 },
  eyebrow: { color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  demoNote: { textAlign: 'center', color: colors.muted, fontSize: 11, marginTop: 4 },
});
