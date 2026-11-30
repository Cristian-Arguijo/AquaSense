import { StyleSheet, Text, View } from 'react-native';
import { Card, Eyebrow, Page } from '@/components/Page';
import { demoHistory, weeklyReadings } from '@/data/demo';
import { colors } from '@/theme';

export default function HistoryScreen() {
  return (
    <Page title="Historial" subtitle="Consulta las lecturas recientes de tu tinaco.">
      <Card>
        <View style={styles.heading}><View><Eyebrow>Nivel de agua</Eyebrow><Text style={styles.chartTitle}>Últimos 7 días</Text></View><Text style={styles.average}>68% prom.</Text></View>
        <View style={styles.chart}>
          {weeklyReadings.map((reading) => <View key={reading.time} style={styles.barColumn}><Text style={styles.barValue}>{reading.level}%</Text><View style={styles.barTrack}><View style={[styles.bar, { height: `${reading.level}%` }]} /></View><Text style={styles.day}>{reading.time}</Text></View>)}
        </View>
      </Card>
      <View style={styles.section}><Eyebrow>Lecturas y eventos</Eyebrow>
        {demoHistory.map((item, index) => <Card key={`${item.time}-${item.event}`} style={styles.eventCard}>
          <View style={[styles.eventDot, { backgroundColor: item.tone === 'warning' ? colors.amber : colors.teal }]} />
          <View style={styles.eventCopy}><Text style={styles.eventTitle}>{item.event}</Text><Text style={styles.eventTime}>{item.time}</Text></View>
          <Text style={[styles.eventValue, item.tone === 'warning' && styles.warningValue]}>{item.value}</Text>
          {index < demoHistory.length - 1 ? <View style={styles.connector} /> : null}
        </Card>)}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, chartTitle: { color: colors.ink, fontSize: 17, fontWeight: '700', marginTop: 4 }, average: { color: colors.teal, backgroundColor: colors.tealPale, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 14, fontSize: 10, fontWeight: '700' },
  chart: { height: 155, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: 15 }, barColumn: { flex: 1, alignItems: 'center', gap: 5 }, barValue: { color: colors.muted, fontSize: 9 }, barTrack: { height: 100, width: 19, borderRadius: 10, backgroundColor: colors.bluePale, justifyContent: 'flex-end', overflow: 'hidden' }, bar: { width: '100%', borderRadius: 10, backgroundColor: colors.teal }, day: { color: colors.muted, fontSize: 10 },
  section: { gap: 10 }, eventCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 11, position: 'relative' }, eventDot: { width: 9, height: 9, borderRadius: 5 }, eventCopy: { flex: 1, gap: 4 }, eventTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' }, eventTime: { color: colors.muted, fontSize: 10 }, eventValue: { color: colors.teal, fontSize: 14, fontWeight: '800' }, warningValue: { color: colors.amber }, connector: { position: 'absolute', left: 19, top: 42, height: 17, width: 1, backgroundColor: colors.border },
});
