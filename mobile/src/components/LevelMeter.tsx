import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme';

export function LevelMeter({ level }: { level: number }) {
  return (
    <View style={styles.wrap} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: level }}>
      <View style={styles.track}><View style={[styles.fill, { width: `${level}%` }]} /></View>
      <View style={styles.labels}><Text style={styles.label}>Vacío</Text><Text style={styles.label}>Capacidad</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 7 },
  track: { height: 12, borderRadius: 99, backgroundColor: colors.bluePale, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 99, backgroundColor: colors.teal },
  labels: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { color: colors.muted, fontSize: 11 },
});
