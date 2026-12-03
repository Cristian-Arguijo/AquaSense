import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Pressable, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  BellRing,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  DropletOff,
  Droplets,
  MinusCircle,
  Sliders,
  SlidersHorizontal,
  TrendingDown,
  Waves,
  WifiOff,
} from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { TankVisualization, Wave, WAVE_A, WAVE_B } from '@/components/tank/TankVisualization';
import {
  AnimatedNumber,
  Caption,
  Card,
  DividedList,
  IconTile,
  InfoHint,
  PrimaryButton,
  SecondaryButton,
  SectionTitle,
  toneColor,
  usePalette,
} from '@/components/ui/Base';
import { DetailList } from '@/components/ui/DetailList';
import { BottomSheet, ContextMenu } from '@/components/ui/Overlays';
import { useAquaSense } from '@/context/AquaSenseContext';
import { tap } from '@/utils/haptics';
import { averageIntervalDays, computeTurnos, formatDuration, streak as turnoStreak, type Turno } from '@/utils/turnos';
import { AreaChart } from '@/components/ui/AreaChart';
import { calculateEstimatedReserveDays } from '@/services/simulationService';
import type { WaterEvent } from '@/types/aquasense';
import { formatDateTime, formatLiters, formatRelativeTime, formatTimeShort, getTimeGreeting } from '@/utils/formatters';
import { LowReserveBanner } from '@/components/pipas/LowReserveBanner';
import { AdBanner } from '@/components/ads/AdBanner';
import { SUBSCRIPTION_CTA_ENABLED } from '@/utils/config';

export default function HomeScreen() {
  const p = usePalette();
  const router = useRouter();
  const {
    activeTank,
    backendConnection,
    setSimulatorOpen,
    simulateWaterArrival,
    stopWaterSupply,
    simulateConsumption,
    updateTankConfig,
    showToast,
  } = useAquaSense();

  const [consumptionOpen, setConsumptionOpen] = useState(false);
  const [dailyOpen, setDailyOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<WaterEvent | null>(null);
  const [dailyInput, setDailyInput] = useState(String(activeTank.tankConfig.dailyConsumptionLiters));

  const { tankConfig, tankState, events, readings } = activeTank;
  const isOffline = tankState.sensorStatus === 'sin_conexion';
  const isArriving = tankState.supplyStatus === 'agua_llegando';
  const isFull = tankState.supplyStatus === 'tanque_lleno';
  const isLow = tankState.levelPct <= tankConfig.lowThresholdPct;
  const reserveDays = calculateEstimatedReserveDays(tankState.availableLiters, tankConfig.dailyConsumptionLiters);
  const recentEvents = events.slice(0, 3);

  const turnos = useMemo(() => computeTurnos(events), [events]);
  const lastTurno = turnos[0];
  const intervalDays = averageIntervalDays(turnos);
  const racha = turnoStreak(turnos);
  const nextTurno =
    lastTurno && intervalDays
      ? new Date(new Date(lastTurno.start).getTime() + intervalDays * 86_400_000)
      : null;

  const spark = useMemo(() => {
    const end = new Date(tankState.lastReadingAt).getTime();
    const last24 = readings.filter((r) => new Date(r.timestamp).getTime() >= end - 24 * 3_600_000);
    const src = last24.length >= 3 ? last24 : readings.slice(-8);
    return src.map((r) => ({ label: formatTimeShort(r.timestamp), value: Math.round(r.levelPct) }));
  }, [readings, tankState.lastReadingAt]);

  const SupplyIcon = isOffline ? WifiOff : isArriving ? Waves : isFull ? CheckCircle2 : DropletOff;
  const supplyLabel = isOffline ? 'Sensor desconectado' : isArriving ? 'Agua llegando' : isFull ? 'Tanque lleno' : 'Sin agua entrando';
  const dotColor = isOffline ? '#F59E0B' : isArriving ? '#00B8D9' : '#10B981';

  const quick = [
    { id: 'consumo', label: 'Consumo', icon: TrendingDown, disabled: isOffline, onPress: () => setConsumptionOpen(true) },
    {
      id: 'turnos',
      label: 'Turnos',
      icon: CalendarClock,
      onPress: () => router.navigate({ pathname: '/history', params: { filter: 'llegada', t: String(Date.now()) } }),
    },
    { id: 'simular', label: 'Simular', icon: SlidersHorizontal, active: isArriving, onPress: () => setSimulatorOpen(true) },
  ];

  return (
    <Screen>
      {/* Saludo + nombre del tanque */}
      <View style={{ gap: 2 }}>
        <Caption style={{ fontWeight: '500' }}>{getTimeGreeting()}</Caption>
        <Text numberOfLines={1} style={{ fontSize: 24, fontWeight: '700', letterSpacing: -0.4, color: p.textPrimary }}>
          {tankConfig.name}
        </Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 28 }}>
          <Pressable onPress={() => setSimulatorOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dotColor }} />
            <Text style={{ fontSize: 12, fontWeight: '500', color: p.textSecondary }}>
              {backendConnection === 'connected'
                ? isOffline ? 'Backend conectado · sensor sin señal' : 'Backend conectado · sensor en línea'
                : backendConnection === 'connecting' ? 'Conectando con AquaSense…'
                : backendConnection === 'offline' ? 'Modo local · backend sin conexión'
                : isOffline ? 'Modo local · sensor sin conexión' : 'Modo local · simulación activa'}
            </Text>
          </Pressable>
          {isLow && !isOffline && (
            <Text style={{ fontSize: 12, fontWeight: '600', color: toneColor(p, 'amber') }}>
              Por debajo de {tankConfig.lowThresholdPct} %
            </Text>
          )}
        </View>
      </View>

      {(isArriving || isFull) && !isOffline && <SupplyBanner arriving={isArriving} level={Math.round(tankState.levelPct)} turno={lastTurno} racha={racha} />}
      {isLow && !isOffline ? <LowReserveBanner days={reserveDays} onRequest={() => router.push({ pathname: '/pipas/new-request', params: { tankId: tankConfig.id } })} /> : <PrimaryButton label="Pedir pipa" onPress={() => router.push({ pathname: '/pipas/new-request', params: { tankId: tankConfig.id } })} />}

      {/* Tarjeta hero */}
      {/* Sin accessibilityRole="button": en web generaría <button> anidados (menú y ayuda dentro) */}
      <Pressable accessibilityLabel="Ver detalles del tanque" onPress={() => router.push('/tank-details')}>
        <LinearGradient
          colors={['#0B2039', '#064270', '#006DAD']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: 22, padding: 18, overflow: 'hidden', shadowColor: '#0B2039', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 }}
        >
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(0,184,217,0.28)', 'rgba(0,184,217,0)']}
            start={{ x: 1, y: 0 }}
            end={{ x: 0.35, y: 0.6 }}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 13, fontWeight: '500', color: 'rgba(234,245,250,0.9)' }}>Reserva de agua</Text>
            <ContextMenu
              label="Acciones del tanque"
              color="#EAF5FA"
              items={[
                { id: 'details', label: 'Ver detalles del tanque', icon: <Waves size={18} color="#006DAD" />, onSelect: () => router.push('/tank-details') },
                {
                  id: 'arrive',
                  label: isArriving ? 'Detener entrada de agua' : 'Simular llegada (+10 %)',
                  icon: <Droplets size={18} color="#006DAD" />,
                  onSelect: () => {
                    if (isOffline) return;
                    if (isArriving) {
                      stopWaterSupply();
                      showToast({ message: 'Entrada de agua detenida.', variant: 'info' });
                    } else {
                      simulateWaterArrival(10);
                      showToast({ message: 'Entrada de agua simulada.', variant: 'info' });
                    }
                  },
                },
                {
                  id: 'consume',
                  label: 'Simular consumo (-120 L)',
                  icon: <MinusCircle size={18} color="#94A3B8" />,
                  onSelect: () => {
                    if (isOffline) return;
                    simulateConsumption(120);
                    showToast({ message: 'Consumo de 120 L registrado.', variant: 'info' });
                  },
                },
                { id: 'settings', label: 'Configurar tanque', icon: <Sliders size={18} color="#94A3B8" />, onSelect: () => router.navigate('/settings') },
              ]}
            />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 4 }}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: 'rgba(234,245,250,0.85)' }}>Te alcanza para</Text>
                <InfoHint
                  color="rgba(234,245,250,0.8)"
                  text="Cálculo orientativo según los litros disponibles y el consumo diario estimado. No es una medición garantizada."
                />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 2 }}>
                <Text style={{ fontSize: 44, fontWeight: '800', letterSpacing: -1.5, color: '#fff' }}>
                  {reserveDays !== null ? `~${reserveDays}` : '—'}
                </Text>
                <Text style={{ fontSize: 18, fontWeight: '600', color: '#fff' }}>
                  {reserveDays === 1 ? 'día' : 'días'}
                </Text>
              </View>
              <View style={{ marginTop: 10, alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }}>
                <AnimatedNumber
                  value={tankState.availableLiters}
                  formatter={(v) => `${Math.round(v).toLocaleString('en-US')} L de ${tankConfig.capacityLiters.toLocaleString('en-US')} L`}
                  style={{ fontSize: 12, fontWeight: '600', color: '#EAF5FA' }}
                />
              </View>
            </View>
            <TankVisualization
              size="compact"
              levelPct={tankState.levelPct}
              availableLiters={tankState.availableLiters}
              capacityLiters={tankConfig.capacityLiters}
              lowThresholdPct={tankConfig.lowThresholdPct}
              supplyStatus={tankState.supplyStatus}
              sensorStatus={tankState.sensorStatus}
              tankType={tankConfig.type}
            />
          </View>

          <View style={{ marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.15)', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <SupplyIcon size={14} color="#00B8D9" />
              <Text style={{ fontSize: 12, fontWeight: '500', color: '#EAF5FA' }}>{supplyLabel}</Text>
            </View>
            <Text style={{ fontSize: 12, color: 'rgba(234,245,250,0.75)' }}>{formatRelativeTime(tankState.lastReadingAt)}</Text>
          </View>
        </LinearGradient>
      </Pressable>

      {/* Acciones rápidas */}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {quick.map((q) => {
          const Icon = q.icon;
          return (
            <Pressable
              key={q.id}
              accessibilityRole="button"
              accessibilityLabel={q.label}
              disabled={q.disabled}
              onPress={() => {
                tap();
                q.onPress();
              }}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 76,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                borderRadius: 16,
                borderWidth: 0.5,
                borderColor: q.active ? p.accent : p.border,
                backgroundColor: q.active ? p.accentSoft : p.surface,
                opacity: q.disabled ? 0.45 : pressed ? 0.8 : 1,
                transform: [{ scale: pressed ? 0.96 : 1 }],
              })}
            >
              <IconTile size={40}>
                <Icon size={20} color={p.accent} />
              </IconTile>
              <Text style={{ fontSize: 12, fontWeight: '500', color: p.textPrimary }}>{q.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Tu turno de agua */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ver historial de turnos de agua"
        onPress={() => router.navigate({ pathname: '/history', params: { filter: 'llegada', t: String(Date.now()) } })}
      >
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <IconTile size={32}>
                <CalendarClock size={16} color={p.accent} />
              </IconTile>
              <SectionTitle>Tu turno de agua</SectionTitle>
            </View>
            <ChevronRight size={16} color={p.textMuted} />
          </View>
          {lastTurno ? (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1, backgroundColor: p.surfaceMuted, borderRadius: 14, padding: 12 }}>
                <Caption style={{ fontWeight: '500' }}>Último turno</Caption>
                <Text style={{ marginTop: 2, fontSize: 18, fontWeight: '700', color: p.textPrimary }}>
                  {formatRelativeTime(lastTurno.start)}
                </Text>
                <Caption>
                  +{Math.round(lastTurno.liters).toLocaleString('en-US')} L{formatDuration(lastTurno.start, lastTurno.end) ? ` · ${formatDuration(lastTurno.start, lastTurno.end)}` : ''}
                </Caption>
              </View>
              <View style={{ flex: 1, backgroundColor: p.surfaceMuted, borderRadius: 14, padding: 12 }}>
                <Caption style={{ fontWeight: '500' }}>Próxima probable</Caption>
                <Text style={{ marginTop: 2, fontSize: 18, fontWeight: '700', color: p.textPrimary, textTransform: 'capitalize' }}>
                  {nextTurno ? nextTurno.toLocaleDateString('es-HN', { weekday: 'short', day: 'numeric', month: 'short' }) : '—'}
                </Text>
                <Caption>{intervalDays ? `Suele llegar cada ~${intervalDays} días` : 'Aún reuniendo datos'}</Caption>
              </View>
            </View>
          ) : (
            <Caption>Todavía no hay turnos registrados. Cuando llegue el agua lo verás aquí.</Caption>
          )}
        </Card>
      </Pressable>

      {/* Publicidad (RP-12): debajo de la información del tanque y del turno de agua */}
      <AdBanner />

      {/* Últimas 24 horas */}
      <Pressable accessibilityRole="button" accessibilityLabel="Ver historial completo" onPress={() => router.navigate('/history')}>
        <Card style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <SectionTitle>Últimas 24 horas</SectionTitle>
            <Text style={{ fontSize: 12, fontWeight: '600', color: p.accent }}>{Math.round(tankState.levelPct)} % ahora</Text>
          </View>
          <AreaChart compact data={spark} height={96} maxXLabels={3} />
        </Card>
      </Pressable>

      {/* Consumo diario */}
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setDailyInput(String(tankConfig.dailyConsumptionLiters));
          setDailyOpen(true);
        }}
      >
        <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 8, rowGap: 2 }}>
              <Caption numberOfLines={1} style={{ fontWeight: '500' }}>Consumo diario estimado</Caption>
            </View>
            <Text style={{ marginTop: 2, fontSize: 18, fontWeight: '700', letterSpacing: -0.3, color: p.textPrimary }}>
              {formatLiters(tankConfig.dailyConsumptionLiters)}
              <Text style={{ fontSize: 12, fontWeight: '500', color: p.textMuted }}> / día</Text>
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <ChevronRight size={16} color={p.textMuted} />
          </View>
        </Card>
      </Pressable>

      {/* Actividad reciente */}
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <SectionTitle>Actividad reciente</SectionTitle>
          <Pressable onPress={() => router.navigate('/history')} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 36 }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: p.accent }}>Ver todo</Text>
            <ChevronRight size={14} color={p.accent} />
          </Pressable>
        </View>
        <DividedList>
          {recentEvents.map((evt) => {
            const pos = evt.deltaLiters > 0;
            const neg = evt.deltaLiters < 0;
            return (
              <Pressable
                key={evt.id}
                accessibilityRole="button"
                onPress={() => setSelectedEvent(evt)}
                style={({ pressed }) => ({ minHeight: 56, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.75 : 1 })}
              >
                <IconTile tone={pos ? 'accent' : neg ? 'slate' : 'amber'}>
                  {neg ? <MinusCircle size={16} color={toneColor(p, 'slate')} /> : <Droplets size={16} color={pos ? p.accent : toneColor(p, 'amber')} />}
                </IconTile>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '500', color: p.textPrimary }}>{evt.title}</Text>
                  <Caption>{formatRelativeTime(evt.timestamp)}</Caption>
                </View>
                {evt.deltaLiters !== 0 && (
                  <Text style={{ fontSize: 14, fontWeight: '600', color: pos ? toneColor(p, 'green') : p.textPrimary }}>
                    {pos ? '+' : ''}
                    {evt.deltaLiters} L
                  </Text>
                )}
                <ChevronRight size={16} color={p.textMuted} />
              </Pressable>
            );
          })}
        </DividedList>
      </View>

      {/* Plan Plus: al final del panel, nunca antes de los datos del tanque */}
      {SUBSCRIPTION_CTA_ENABLED ? (
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <IconTile size={36}>
              <BellRing size={18} color={p.accent} />
            </IconTile>
            <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: p.textPrimary }}>Recibe avisos por WhatsApp o SMS</Text>
          </View>
          <SecondaryButton label="Ver Plan Plus" onPress={() => router.push('/plan-plus')} />
        </Card>
      ) : null}

      {/* Hoja: registrar consumo */}
      <BottomSheet open={consumptionOpen} onClose={() => setConsumptionOpen(false)} title="Registrar consumo" subtitle="Simulación rápida">
        <View style={{ gap: 12, paddingBottom: 8 }}>
          <Caption>Selecciona un monto de consumo para simular el descenso en {tankConfig.name}.</Caption>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[
              { liters: 80, label: 'Uso ligero' },
              { liters: 150, label: 'Uso medio' },
              { liters: 350, label: 'Día completo' },
            ].map((opt) => (
              <Pressable
                key={opt.liters}
                accessibilityRole="button"
                onPress={() => {
                  simulateConsumption(opt.liters);
                  setConsumptionOpen(false);
                  showToast({ message: `Consumo de ${opt.liters} L registrado.`, variant: 'info' });
                }}
                style={({ pressed }) => ({ flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderWidth: 0.5, borderColor: p.border, backgroundColor: p.surfaceMuted, opacity: pressed ? 0.75 : 1 })}
              >
                <Text style={{ fontSize: 16, fontWeight: '700', color: p.textPrimary }}>-{opt.liters} L</Text>
                <Caption>{opt.label}</Caption>
              </Pressable>
            ))}
          </View>
        </View>
      </BottomSheet>

      {/* Hoja: consumo diario estimado */}
      <BottomSheet open={dailyOpen} onClose={() => setDailyOpen(false)} title="Consumo diario estimado" subtitle={tankConfig.name}>
        <View style={{ gap: 14, paddingBottom: 8 }}>
          <Caption>Este valor orientativo (modo demostración) se usa para estimar los días aproximados de reserva.</Caption>
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: p.textPrimary }}>Litros por día</Text>
            <TextInput
              keyboardType="number-pad"
              value={dailyInput}
              onChangeText={setDailyInput}
              accessibilityLabel="Litros por día"
              style={{ minHeight: 48, borderRadius: 16, borderWidth: 0.5, borderColor: p.border, backgroundColor: p.surfaceMuted, paddingHorizontal: 16, fontSize: 16, fontWeight: '700', color: p.textPrimary }}
            />
          </View>
          <PrimaryButton
            label="Guardar estimación"
            onPress={() => {
              const parsed = Number(dailyInput);
              if (Number.isNaN(parsed) || parsed < 20 || parsed > 10000) {
                showToast({ message: 'Ingresa un valor válido entre 20 y 10,000 L.', variant: 'error' });
                return;
              }
              updateTankConfig({ dailyConsumptionLiters: Math.round(parsed) });
              setDailyOpen(false);
              showToast({ message: 'Consumo diario actualizado.', variant: 'success' });
            }}
          />
        </View>
      </BottomSheet>

      {/* Hoja: detalle de evento */}
      <BottomSheet open={Boolean(selectedEvent)} onClose={() => setSelectedEvent(null)} title={selectedEvent?.title ?? ''} subtitle="Detalle de actividad">
        {selectedEvent && (
          <View style={{ gap: 14, paddingBottom: 8 }}>
            <Text style={{ fontSize: 14, color: p.textSecondary, lineHeight: 20 }}>{selectedEvent.description}</Text>
            <DetailList
              rows={[
                { label: 'Fecha y hora', value: formatDateTime(selectedEvent.timestamp) },
                { label: 'Nivel', value: `${Math.round(selectedEvent.levelPctBefore)} % → ${Math.round(selectedEvent.levelPctAfter)} %`, strong: true },
                { label: 'Volumen', value: `${formatLiters(selectedEvent.litersBefore)} → ${formatLiters(selectedEvent.litersAfter)}`, strong: true },
              ]}
            />
          </View>
        )}
      </BottomSheet>
    </Screen>
  );
}

/** Aviso destacado: llegada del agua / turno aprovechado */
function SupplyBanner({ arriving, level, turno, racha }: { arriving: boolean; level: number; turno?: Turno; racha: number }) {
  const [pulse] = useState(() => new Animated.Value(0.35));
  const [drops] = useState(() => [0, 1, 2, 3, 4].map(() => new Animated.Value(0)));
  useEffect(() => {
    if (!arriving) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.35, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [arriving, pulse]);
  // gotitas que suben una sola vez al llegar al 100 %
  useEffect(() => {
    if (arriving) return;
    Animated.stagger(
      120,
      drops.map((d) => Animated.timing(d, { toValue: 1, duration: 1400, easing: Easing.out(Easing.cubic), useNativeDriver: true }))
    ).start();
  }, [arriving, drops]);

  if (arriving) {
    return (
      <LinearGradient
        colors={['#0E8FB8', '#00B8D9']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        accessibilityRole="alert"
        style={{ borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}
      >
        <Animated.View style={{ opacity: pulse }}>
          <Droplets size={22} color="#fff" />
        </Animated.View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#fff' }}>¡Llegó el agua!</Text>
          <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)' }}>El tanque se está llenando · {level} %</Text>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#0F6B3A', '#16A34A', '#34D399']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      accessibilityRole="alert"
      style={{ borderRadius: 20, padding: 16, paddingBottom: 26, overflow: 'hidden', gap: 8 }}
    >
      {/* gotitas ascendentes */}
      {drops.map((d, i) => (
        <Animated.View
          key={i}
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: 8,
            right: 18 + i * 22,
            width: 8 + (i % 3) * 3,
            height: 8 + (i % 3) * 3,
            borderRadius: 8,
            backgroundColor: 'rgba(255,255,255,0.55)',
            opacity: d.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
            transform: [{ translateY: d.interpolate({ inputRange: [0, 1], outputRange: [0, -70 - i * 8] }) }],
          }}
        />
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
          <CheckCircle2 size={26} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', letterSpacing: -0.3, color: '#fff' }}>Turno de agua aprovechado</Text>
          <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.92)' }}>
            {turno
              ? `+${Math.round(turno.liters).toLocaleString('en-US')} L${formatDuration(turno.start, turno.end) ? ` en ${formatDuration(turno.start, turno.end)}` : ''} · tanque al 100 %`
              : 'Tu tanque está al 100 %. Ya puedes cerrar la entrada.'}
          </Text>
        </View>
      </View>
      {racha >= 2 && (
        <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: '#fff' }}>🔥 Racha: {racha} turnos seguidos sin perder el agua</Text>
        </View>
      )}
      {/* olas en el borde inferior */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 16, overflow: 'hidden' }}>
        <Wave path={WAVE_A} color="rgba(255,255,255,0.35)" opacity={1} width={420} height={16} durationMs={7000} />
        <Wave path={WAVE_B} color="rgba(255,255,255,0.5)" opacity={1} width={420} height={16} durationMs={4500} reverse top={3} />
      </View>
    </LinearGradient>
  );
}
