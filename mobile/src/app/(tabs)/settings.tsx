import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Card, Eyebrow, Page } from '@/components/Page';
import { colors } from '@/theme';

function SettingToggle({ title, description, initialValue }: { title: string; description: string; initialValue: boolean }) {
  const [enabled, setEnabled] = useState(initialValue);
  return <View style={styles.setting}><View style={styles.settingCopy}><Text style={styles.settingTitle}>{title}</Text><Text style={styles.settingDescription}>{description}</Text></View><Switch value={enabled} onValueChange={setEnabled} trackColor={{ false: '#D7E0E4', true: '#8CCDC4' }} thumbColor={enabled ? colors.teal : '#FFFFFF'} accessibilityLabel={title} /></View>;
}

export default function SettingsScreen() {
  return (
    <Page title="Configuración" subtitle="Personaliza las preferencias de AquaSense.">
      <Card style={styles.profile}><View style={styles.avatar}><Text style={styles.avatarText}>CA</Text></View><View style={styles.profileCopy}><Text style={styles.profileName}>Cuenta de demostración</Text><Text style={styles.profileMeta}>Copanbyte AquaSense · Versión 1.0</Text></View></Card>
      <Eyebrow>Preferencias</Eyebrow>
      <Card><SettingToggle title="Alertas de nivel bajo" description="Avisarme cuando el nivel sea menor al 25%." initialValue /><View style={styles.divider} /><SettingToggle title="Resumen diario" description="Recibir un resumen del consumo de agua." initialValue={false} /></Card>
      <Eyebrow>Tu dispositivo</Eyebrow>
      <Card><View style={styles.device}><View style={styles.deviceIcon}><Text style={styles.deviceGlyph}>▤</Text></View><View style={styles.deviceCopy}><Text style={styles.settingTitle}>Tinaco principal</Text><Text style={styles.settingDescription}>Capacidad · 850 litros</Text></View><View style={styles.connected}><View style={styles.dot} /><Text style={styles.connectedText}>Demo</Text></View></View></Card>
      <Text style={styles.disclaimer}>Las preferencias se guardan solo durante esta sesión de demostración.</Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center' }, avatar: { width: 44, height: 44, borderRadius: 15, backgroundColor: colors.tealPale, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: colors.tealDark, fontWeight: '800' }, profileCopy: { flex: 1, gap: 4 }, profileName: { color: colors.ink, fontSize: 14, fontWeight: '700' }, profileMeta: { color: colors.muted, fontSize: 11 },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 8 }, settingCopy: { flex: 1, gap: 4 }, settingTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' }, settingDescription: { color: colors.muted, fontSize: 11, lineHeight: 16 }, divider: { height: 1, backgroundColor: colors.border },
  device: { flexDirection: 'row', alignItems: 'center', gap: 10 }, deviceIcon: { width: 38, height: 38, backgroundColor: colors.bluePale, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }, deviceGlyph: { color: colors.blue, fontSize: 16 }, deviceCopy: { flex: 1, gap: 4 }, connected: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.greenPale, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 14 }, dot: { width: 6, height: 6, backgroundColor: colors.green, borderRadius: 4 }, connectedText: { color: colors.green, fontSize: 10, fontWeight: '700' },
  disclaimer: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center', paddingHorizontal: 12 },
});
