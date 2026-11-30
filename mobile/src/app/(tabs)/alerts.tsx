import { StyleSheet, Text, View } from 'react-native';
import { Card, Eyebrow, Page } from '@/components/Page';
import { demoAlerts } from '@/data/demo';
import { colors } from '@/theme';

const alertStyles = {
  warning: { bg: colors.amberPale, fg: colors.amber, symbol: '!' },
  info: { bg: colors.bluePale, fg: colors.blue, symbol: '↗' },
  success: { bg: colors.greenPale, fg: colors.green, symbol: '✓' },
} as const;

export default function AlertsScreen() {
  return (
    <Page title="Alertas" subtitle="Avisos y cambios importantes de tu sistema.">
      <Card style={styles.summary}><View style={styles.summaryIcon}><Text style={styles.summaryGlyph}>!</Text></View><View style={styles.summaryCopy}><Text style={styles.summaryTitle}>Todo bajo control</Text><Text style={styles.summaryText}>Tu tinaco está en un nivel saludable.</Text></View></Card>
      <Eyebrow>Recientes</Eyebrow>
      {demoAlerts.map((alert) => {
        const tone = alertStyles[alert.severity];
        return (
          <Card key={alert.id}>
            <View style={styles.row}><View style={[styles.icon, { backgroundColor: tone.bg }]}><Text style={[styles.glyph, { color: tone.fg }]}>{tone.symbol}</Text></View><View style={styles.copy}><View style={styles.titleRow}><Text style={styles.title}>{alert.title}</Text>{alert.unread ? <View style={styles.unread} /> : null}</View><Text style={styles.description}>{alert.description}</Text><Text style={styles.time}>{alert.time}</Text></View></View>
          </Card>
        );
      })}
    </Page>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.tealPale, borderColor: '#C9E9E5' },
  summaryIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }, summaryGlyph: { color: colors.teal, fontSize: 17, fontWeight: '800' },
  summaryCopy: { flex: 1, gap: 3 }, summaryTitle: { color: colors.tealDark, fontWeight: '700', fontSize: 14 }, summaryText: { color: colors.tealDark, fontSize: 12 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' }, icon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }, glyph: { fontSize: 17, fontWeight: '800' },
  copy: { flex: 1, gap: 5 }, titleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 }, title: { color: colors.ink, fontSize: 14, fontWeight: '700' }, description: { color: colors.muted, fontSize: 12, lineHeight: 18 }, time: { color: colors.muted, fontSize: 10, marginTop: 2 }, unread: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.teal },
});
