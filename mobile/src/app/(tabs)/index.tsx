import { StyleSheet, Text, View } from 'react-native';
import { Card, Eyebrow, Page } from '@/components/Page';
import { LevelMeter } from '@/components/LevelMeter';
import { currentReading, demoAlerts } from '@/data/demo';
import { colors } from '@/theme';

export default function HomeScreen() {
  return (
    <Page title="Resumen de agua" subtitle="Así está tu tinaco en este momento.">
      <Card style={styles.hero}>
        <View style={styles.row}>
          <Eyebrow>{currentReading.tankName}</Eyebrow>
          <View style={styles.connected}><View style={styles.dot} /><Text style={styles.connectedText}>{currentReading.connection}</Text></View>
        </View>
        <View style={styles.levelRow}>
          <Text style={styles.level}>{currentReading.level}<Text style={styles.percent}>%</Text></Text>
          <View style={styles.amount}><Text style={styles.amountValue}>{Math.round(currentReading.capacity * currentReading.level / 100)} L</Text><Text style={styles.amountLabel}>de {currentReading.capacity} L</Text></View>
        </View>
        <LevelMeter level={currentReading.level} />
        <Text style={styles.updated}>Última lectura · {currentReading.updatedAt}</Text>
      </Card>
      <View style={styles.stats}>
        <Card style={styles.statCard}><Text style={styles.statIcon}>↗</Text><Eyebrow>Consumo hoy</Eyebrow><Text style={styles.statValue}>148 <Text style={styles.statUnit}>L</Text></Text><Text style={styles.statHint}>Dentro de lo habitual</Text></Card>
        <Card style={styles.statCard}><Text style={styles.statIcon}>◷</Text><Eyebrow>Autonomía</Eyebrow><Text style={styles.statValue}>2.4 <Text style={styles.statUnit}>días</Text></Text><Text style={styles.statHint}>Al ritmo actual</Text></Card>
      </View>
      <Card>
        <View style={styles.sectionHeading}><Text style={styles.cardTitle}>Actividad reciente</Text><Text style={styles.link}>Ver alertas</Text></View>
        <View style={styles.alertRow}><View style={styles.alertIcon}><Text style={styles.alertGlyph}>!</Text></View><View style={styles.alertCopy}><Text style={styles.alertTitle}>{demoAlerts[0]?.title}</Text><Text style={styles.alertDescription}>Ayer · El nivel bajó del 25%</Text></View></View>
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.tealDark, borderColor: colors.tealDark, padding: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  connected: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.13)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#82E2B2' }, connectedText: { color: '#E6FFEF', fontSize: 11, fontWeight: '600' },
  levelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 7 },
  level: { color: '#FFFFFF', fontSize: 58, fontWeight: '800', letterSpacing: -2 }, percent: { fontSize: 28, fontWeight: '600' },
  amount: { alignItems: 'flex-end', gap: 3 }, amountValue: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' }, amountLabel: { color: '#B9D8DB', fontSize: 11 },
  updated: { color: '#B9D8DB', fontSize: 11, marginTop: 2 },
  stats: { flexDirection: 'row', gap: 10 }, statCard: { flex: 1, padding: 13, gap: 6 },
  statIcon: { fontSize: 18, color: colors.teal, fontWeight: '700' }, statValue: { color: colors.ink, fontSize: 22, fontWeight: '800' }, statUnit: { fontSize: 12, fontWeight: '600', color: colors.muted }, statHint: { fontSize: 10, color: colors.muted },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, cardTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' }, link: { color: colors.teal, fontSize: 12, fontWeight: '700' },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 11 }, alertIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.amberPale, alignItems: 'center', justifyContent: 'center' }, alertGlyph: { color: colors.amber, fontSize: 16, fontWeight: '800' }, alertCopy: { flex: 1, gap: 3 }, alertTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' }, alertDescription: { color: colors.muted, fontSize: 11 },
});
