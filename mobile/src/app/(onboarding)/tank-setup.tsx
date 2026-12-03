import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { router } from 'expo-router';
import { AlertCircle, ArrowRight, Bell, Check, ChevronDown, Droplets, Gauge, SlidersHorizontal, Waves } from 'lucide-react-native';
import { F, FlowButton, FlowHeader, FlowShell, SetupStepper } from '@/components/flow/FlowKit';
import { useAquaSense } from '@/context/AquaSenseContext';
import { useAuth } from '@/context/AuthContext';
import { useOnboardingDraft, type TankDraft, type TankSourceType } from '@/context/OnboardingDraftContext';
import { useSensor } from '@/context/SensorContext';

const CAPACITY_PRESETS = [1100, 2500, 5000, 10000];
const SOURCES: { id: TankSourceType; label: string }[] = [
  { id: 'red_municipal', label: 'Red municipal por turnos' },
  { id: 'bomba_automatica', label: 'Bomba automática' },
  { id: 'turno_programado', label: 'Pipa / Llenado manual' },
];

const card = { borderRadius: 16, borderWidth: 1, borderColor: F.border, backgroundColor: '#fff' } as const;
const fmt = (n: number) => n.toLocaleString('es-MX');

export default function TankSetupScreen() {
  const { isGuest, signOut } = useAuth();
  const sensor = useSensor();
  const aqua = useAquaSense();
  const { tankDraft, setTankDraft } = useOnboardingDraft();
  // «primer tanque» = el usuario todavía no tiene tanques propios (los de demostración no cuentan)
  const isFirstTank = !!aqua.state.demoSeed || aqua.state.tanks.length === 0 || !sensor.onboardingDone;

  const [name, setName] = useState(tankDraft?.name ?? (isFirstTank ? 'Cisterna Principal' : 'Tinaco Secundario'));
  const [capacity, setCapacity] = useState(tankDraft?.capacityLiters ?? 2500);
  const [percent, setPercent] = useState(tankDraft?.currentPercent ?? 65);
  const [threshold, setThreshold] = useState(tankDraft?.lowAlertThreshold ?? 20);
  const [usableHeight, setUsableHeight] = useState(String(tankDraft?.usableHeightCm ?? 120));
  const [source, setSource] = useState<TankSourceType>(tankDraft?.sourceType ?? 'red_municipal');
  const [schedule, setSchedule] = useState(tankDraft?.turnSchedule ?? 'Lun / Mié / Vie · 06:00 - 10:00');
  const [advanced, setAdvanced] = useState(false);
  const [error, setError] = useState('');

  const back = () => {
    if (router.canGoBack()) router.back();
    else if (isGuest) void signOut();
    else router.replace('/(onboarding)/post-signup');
  };

  const submit = () => {
    const n = name.trim();
    if (!n) return setError('Ingresa un nombre para identificar tu tanque.');
    if (!Number.isFinite(capacity) || capacity < 100) return setError('La capacidad debe ser de al menos 100 litros.');
    const height = Number(usableHeight.replace(',', '.'));
    if (!Number.isFinite(height) || height < 10 || height > 1000) {
      setAdvanced(true);
      return setError('La altura útil debe estar entre 10 y 1,000 cm (distancia del sensor al fondo del tanque vacío).');
    }
    setError('');
    const draft: TankDraft = {
      name: n,
      capacityLiters: Math.round(capacity),
      currentPercent: percent,
      lowAlertThreshold: threshold,
      usableHeightCm: Math.round(height * 10) / 10,
      sourceType: source,
      turnSchedule: schedule.trim() || 'Sin horario definido',
    };
    setTankDraft(draft);
    router.push('/(onboarding)/measurement');
  };

  const estimated = Math.round((capacity * percent) / 100);

  return (
    <FlowShell header={<><FlowHeader onBack={back} /><SetupStepper currentStep={1} /></>}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: '#EBF4FC', alignItems: 'center', justifyContent: 'center' }}>
          <Droplets size={20} color={F.link} />
        </View>
        <Text style={{ marginTop: 8, fontSize: 22, fontWeight: '700', letterSpacing: -0.3, color: F.ink, textAlign: 'center' }}>
          {isFirstTank ? 'Configura tu primer tanque' : 'Agregar nuevo tanque'}
        </Text>
        <Text style={{ marginTop: 4, fontSize: 13, color: F.muted, lineHeight: 18, textAlign: 'center', maxWidth: 300 }}>
          {isGuest ? 'Modalidad invitado: los datos se guardarán localmente en este dispositivo.' : 'Indica el nombre, la capacidad y el nivel actual de tu tanque o cisterna.'}
        </Text>
      </View>

      <View style={{ marginTop: 16, gap: 14 }}>
        <View style={[card, { paddingHorizontal: 14, paddingVertical: 10 }]}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: F.ink }}>Nombre del tanque o cisterna</Text>
          <TextInput accessibilityLabel="Nombre del tanque" value={name} onChangeText={setName} placeholder="Ej. Cisterna Principal o Tinaco Techo" placeholderTextColor={F.placeholder} style={{ fontSize: 14, color: F.ink, paddingVertical: 2, marginTop: 2 }} />
        </View>

        <View style={[card, { padding: 14 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Gauge size={16} color={F.link} />
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: F.ink }}>Capacidad total (Litros)</Text>
            </View>
            <Text style={{ fontSize: 13, fontWeight: '700', color: F.link }}>{fmt(capacity)} L</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
            {CAPACITY_PRESETS.map((preset) => {
              const active = capacity === preset;
              return (
                <Pressable key={preset} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => setCapacity(preset)} style={{ flex: 1, minHeight: 38, borderRadius: 12, borderWidth: 1, borderColor: active ? F.blue : F.border, backgroundColor: active ? F.blue : '#F5FAFF', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: active ? '#fff' : F.ink }}>{preset >= 1000 ? `${preset / 1000}k L` : `${preset} L`}</Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            accessibilityLabel="Capacidad personalizada en litros"
            keyboardType="number-pad"
            value={String(capacity || '')}
            onChangeText={(t) => setCapacity(Number(t.replace(/[^0-9]/g, '')) || 0)}
            style={{ borderRadius: 12, borderWidth: 1, borderColor: F.border, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13.5, color: F.ink }}
          />
        </View>

        <View style={[card, { padding: 14 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Waves size={16} color={F.link} />
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: F.ink }}>Nivel inicial estimado</Text>
            </View>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: F.link }}>{percent}% ({fmt(estimated)} L)</Text>
          </View>
          <Slider accessibilityLabel="Nivel inicial estimado" value={percent} minimumValue={0} maximumValue={100} step={1} minimumTrackTintColor={F.blue} maximumTrackTintColor="#CBD5E1" thumbTintColor={F.blue} onValueChange={(v) => setPercent(Math.round(v))} style={{ height: 40, marginTop: 6 }} />
        </View>

        <View style={{ borderRadius: 16, borderWidth: 1, borderColor: F.border, backgroundColor: '#F8FBFF', overflow: 'hidden' }}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: advanced }} onPress={() => setAdvanced((a) => !a)} style={{ minHeight: 48, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <SlidersHorizontal size={16} color={F.link} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: F.ink }}>Alerta mínima y turno de suministro</Text>
                <Text numberOfLines={1} style={{ fontSize: 11.5, color: F.muted }}>Alerta al {threshold}% · Editable ahora o después</Text>
              </View>
            </View>
            <ChevronDown size={16} color={F.faint} style={{ transform: [{ rotate: advanced ? '180deg' : '0deg' }] }} />
          </Pressable>
          {advanced ? (
            <View style={{ paddingHorizontal: 14, paddingBottom: 14, paddingTop: 8, gap: 12, borderTopWidth: 1, borderTopColor: '#E2ECF5', backgroundColor: '#fff' }}>
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Bell size={16} color={F.link} />
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: F.ink }}>Alerta de nivel bajo</Text>
                  </View>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: F.ink }}>{threshold}%</Text>
                </View>
                <Slider accessibilityLabel="Porcentaje de alerta de nivel bajo" value={threshold} minimumValue={10} maximumValue={45} step={5} minimumTrackTintColor={F.blue} maximumTrackTintColor="#CBD5E1" thumbTintColor={F.blue} onValueChange={(v) => setThreshold(Math.round(v))} style={{ height: 40 }} />
              </View>
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: F.ink }}>Altura útil del tanque (cm)</Text>
                <TextInput
                  accessibilityLabel="Altura útil en centímetros"
                  keyboardType="decimal-pad"
                  value={usableHeight}
                  onChangeText={(t) => { setUsableHeight(t.replace(/[^0-9.,]/g, '')); setError(''); }}
                  style={{ borderRadius: 12, borderWidth: 1, borderColor: F.border, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13.5, color: F.ink }}
                />
                <Text style={{ fontSize: 11.5, lineHeight: 16, color: F.muted }}>
                  Distancia del sensor al fondo cuando el tanque está vacío. De ella depende el cálculo del nivel y de los litros.
                </Text>
              </View>
              <View style={{ gap: 8 }}>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: F.ink }}>Fuente y turno de suministro</Text>
                {SOURCES.map((opt) => {
                  const active = source === opt.id;
                  return (
                    <Pressable key={opt.id} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => setSource(opt.id)} style={{ minHeight: 40, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: active ? F.link : '#E2ECF5', backgroundColor: active ? F.soft : '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 13, fontWeight: active ? '600' : '500', color: active ? F.ink : F.muted }}>{opt.label}</Text>
                      {active ? <Check size={16} color={F.link} /> : null}
                    </Pressable>
                  );
                })}
                <TextInput accessibilityLabel="Horario o nota de turno" value={schedule} onChangeText={setSchedule} placeholder="Ej. Lun / Mié / Vie · 06:00 - 10:00" placeholderTextColor={F.placeholder} style={{ borderRadius: 12, borderWidth: 1, borderColor: F.border, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, color: F.ink }} />
              </View>
            </View>
          ) : null}
        </View>

        {error ? (
          <View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
            <AlertCircle size={16} color={F.danger} />
            <Text style={{ flex: 1, fontSize: 12.5, fontWeight: '500', color: F.danger }}>{error}</Text>
          </View>
        ) : null}
      </View>

      <FlowButton label="Continuar" iconRight={<ArrowRight size={16} color="#fff" />} style={{ marginTop: 16 }} onPress={submit} />
    </FlowShell>
  );
}
