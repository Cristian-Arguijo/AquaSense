import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, TextInput, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { AlertCircle, ArrowRight, Check, Cpu, Info, MessageCircle, Wifi } from 'lucide-react-native';
import { F, FlowButton, FlowDialog, FlowHeader, FlowShell, H1, Lead, SetupStepper } from '@/components/flow/FlowKit';
import { ManualClipboardOptionIcon, MeasurementSensorIllustration, SensorBoxOptionIcon } from '@/components/flow/Illustrations';
import { useAuth } from '@/context/AuthContext';
import { useOnboardingDraft, type MeasurementSelection } from '@/context/OnboardingDraftContext';

// Número de WhatsApp de Copanbyte AquaSense para cotizar o contratar sensor (valor del prototipo)
const COPANBYTE_WHATSAPP_NUMBER = '50400000000';
type Phase = 'idle' | 'connecting' | 'linked';

export default function MeasurementSetupScreen() {
  const { user } = useAuth();
  const { tankDraft, measurement, setMeasurement } = useOnboardingDraft();
  const [mode, setMode] = useState<'sensor' | 'manual'>(measurement?.measurementMode ?? 'sensor');
  const [modalOpen, setModalOpen] = useState(false);
  const [sensorId, setSensorId] = useState(measurement?.sensorId ?? 'AQS-000123');
  const [sensorError, setSensorError] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [resolvedCode, setResolvedCode] = useState('');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  if (!tankDraft) return <Redirect href="/(onboarding)/tank-setup" />;

  const whatsappUrl = `https://wa.me/${COPANBYTE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hola equipo Copanbyte AquaSense, soy ${user?.name ?? 'un usuario'}. Configuré mi tanque "${tankDraft.name}" (${tankDraft.capacityLiters} L) y quiero información para comprar o contratar un sensor.`
  )}`;
  const openWhatsapp = () => void Linking.openURL(whatsappUrl).catch(() => {});

  const goNext = (selection: MeasurementSelection) => {
    setMeasurement(selection);
    router.push('/(onboarding)/setup-complete');
  };

  const primary = () => {
    if (mode === 'manual') return goNext({ measurementMode: 'manual', hasSensor: false });
    setSensorError('');
    setPhase('idle');
    setModalOpen(true);
  };

  const linkSensor = () => {
    const cleaned = sensorId.trim();
    if (cleaned.length > 0 && cleaned.length < 4) return setSensorError('El código del sensor debe tener al menos 4 caracteres.');
    const code = (cleaned || 'AQS-000123').toUpperCase();
    setSensorError('');
    setResolvedCode(code);
    setPhase('connecting');
    timers.current.push(
      setTimeout(() => {
        setPhase('linked');
        timers.current.push(
          setTimeout(() => {
            setModalOpen(false);
            setPhase('idle');
            goNext({ measurementMode: 'sensor', hasSensor: true, sensorId: code });
          }, 950)
        );
      }, 900)
    );
  };

  const useManualWhileWaiting = () => {
    setSensorError('');
    setModalOpen(false);
    setPhase('idle');
    goNext({ measurementMode: 'manual', hasSensor: false, sensorPurchaseRequested: true });
  };

  const options = [
    { id: 'sensor' as const, icon: <SensorBoxOptionIcon />, title: 'Con sensor (Automática)', text: 'Mide el nivel de agua en tiempo real y lo actualiza automáticamente.' },
    { id: 'manual' as const, icon: <ManualClipboardOptionIcon />, title: 'Manual', text: 'Registras el nivel de agua cuando lo necesites.' },
  ];

  return (
    <FlowShell header={<><FlowHeader onBack={() => router.back()} /><SetupStepper currentStep={2} /></>}>
      <View style={{ alignItems: 'center' }}>
        <MeasurementSensorIllustration />
        <H1 size={23} style={{ marginTop: 4 }}>¿Cómo medirás el nivel de agua?</H1>
        <Lead style={{ marginTop: 6, fontSize: 13.5, maxWidth: 300 }}>Elige la modalidad que prefieres. Puedes cambiarla más adelante.</Lead>
      </View>

      <View accessibilityRole="radiogroup" style={{ marginTop: 16, gap: 12 }}>
        {options.map((o) => {
          const active = mode === o.id;
          return (
            <Pressable key={o.id} accessibilityRole="radio" accessibilityState={{ checked: active }} onPress={() => setMode(o.id)} style={{ borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: active ? 2 : 1, borderColor: active ? F.link : F.border, backgroundColor: active ? '#F7FBFF' : '#fff' }}>
              {o.icon}
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14.5, fontWeight: '700', color: F.ink }}>{o.title}</Text>
                <Text style={{ marginTop: 4, fontSize: 12, color: F.muted, lineHeight: 16 }}>{o.text}</Text>
              </View>
              <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: active ? F.link : '#CBD5E1', alignItems: 'center', justifyContent: 'center' }}>
                {active ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: F.link }} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={{ marginTop: 14, borderRadius: 16, backgroundColor: F.soft, padding: 14, flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: F.softIcon, alignItems: 'center', justifyContent: 'center' }}>
          <Info size={18} color={F.link} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: F.link }}>Consejo</Text>
          <Text style={{ marginTop: 2, fontSize: 12, color: F.muted, lineHeight: 16 }}>Si ya tienes un sensor, elige la opción automática. Si no, puedes empezar con la opción manual.</Text>
          {mode === 'manual' ? (
            <Pressable accessibilityRole="link" onPress={openWhatsapp} style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <MessageCircle size={14} color={F.link} />
              <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: F.link, textDecorationLine: 'underline' }}>¿Aún no tienes sensor? Solicitar por WhatsApp</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlowButton label="Continuar" iconRight={<ArrowRight size={16} color="#fff" />} style={{ marginTop: 16 }} onPress={primary} />

      <FlowDialog open={modalOpen} onClose={() => setModalOpen(false)} title="" closable={phase === 'idle'}>
        {phase === 'connecting' ? (
          <View style={{ alignItems: 'center', paddingVertical: 24 }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#EBF4FC', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
              <Wifi size={32} color={F.link} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <ActivityIndicator size="small" color={F.link} />
              <Text style={{ fontSize: 17, fontWeight: '700', color: F.ink }}>Vinculando sensor...</Text>
            </View>
            <Text style={{ marginTop: 6, fontSize: 13, color: F.muted, textAlign: 'center', lineHeight: 18 }}>
              Verificando señal con <Text style={{ fontWeight: '700', color: F.ink }}>{resolvedCode}</Text> para <Text style={{ fontWeight: '700', color: F.ink }}>{tankDraft.name}</Text>.
            </Text>
          </View>
        ) : phase === 'linked' ? (
          <View style={{ alignItems: 'center', paddingVertical: 24 }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: F.success, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
              <Check size={32} color="#fff" strokeWidth={3} />
            </View>
            <Text style={{ fontSize: 18, fontWeight: '700', color: F.ink }}>¡Sensor vinculado!</Text>
            <Text style={{ marginTop: 6, fontSize: 13, color: F.muted, textAlign: 'center' }}>
              Dispositivo <Text style={{ fontWeight: '700', color: F.ink }}>{resolvedCode}</Text> conectado correctamente.
            </Text>
            <Text style={{ marginTop: 8, fontSize: 12.5, fontWeight: '600', color: F.link }}>Lectura inicial detectada: {tankDraft.currentPercent}% · Señal óptima</Text>
          </View>
        ) : (
          <View>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: '#EBF4FC', alignItems: 'center', justifyContent: 'center' }}>
                <Cpu size={24} color={F.link} />
              </View>
              <Text style={{ marginTop: 12, fontSize: 20, fontWeight: '700', color: F.ink }}>Vincular sensor AquaSense</Text>
              <Text style={{ marginTop: 4, fontSize: 13, color: F.muted, textAlign: 'center', lineHeight: 18 }}>
                Ingresa el código de tu sensor para activar la medición automática en <Text style={{ fontWeight: '700', color: F.ink }}>{tankDraft.name}</Text>.
              </Text>
            </View>
            <View style={{ marginTop: 16, gap: 10 }}>
              <View style={{ borderRadius: 16, borderWidth: 1, borderColor: F.border, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Cpu size={20} color={F.icon} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: F.ink }}>Código del sensor (opcional en demo)</Text>
                  <TextInput accessibilityLabel="Código del sensor" value={sensorId} onChangeText={(t) => { setSensorId(t); setSensorError(''); }} placeholder="AQS-000123" placeholderTextColor={F.placeholder} autoCapitalize="characters" style={{ fontSize: 14, color: F.ink, paddingVertical: 2 }} />
                </View>
              </View>
              {sensorError ? (
                <View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
                  <AlertCircle size={14} color={F.danger} />
                  <Text style={{ flex: 1, fontSize: 12, fontWeight: '500', color: F.danger }}>{sensorError}</Text>
                </View>
              ) : null}
              <FlowButton label="Vincular y continuar" iconRight={<ArrowRight size={16} color="#fff" />} style={{ height: 48 }} onPress={linkSensor} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 16 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: F.line }} />
              <Text style={{ fontSize: 12, fontWeight: '600', color: F.faint }}>¿Aún no tienes sensor?</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: F.line }} />
            </View>
            <View style={{ gap: 10 }}>
              <Pressable accessibilityRole="link" onPress={openWhatsapp} style={({ pressed }) => ({ height: 46, borderRadius: 23, backgroundColor: pressed ? '#199346' : F.success, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 })}>
                <MessageCircle size={16} color="#fff" />
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#fff' }}>Contratar / comprar por WhatsApp</Text>
              </Pressable>
              <FlowButton label="Usar modo manual mientras llega" variant="outline" style={{ height: 46 }} onPress={useManualWhileWaiting} />
            </View>
          </View>
        )}
      </FlowDialog>
    </FlowShell>
  );
}
