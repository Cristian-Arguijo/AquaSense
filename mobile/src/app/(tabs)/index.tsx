import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  Bell,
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
import { TankVisualization } from '@/components/tank/TankVisualization';
import {
  AnimatedNumber,
  Caption,
  Card,
  DividedList,
  IconTile,
  InfoHint,
  NotificationBadge,
  PrimaryButton,
  SectionTitle,
  toneColor,
  usePalette,
} from '@/components/ui/Base';
import { DetailList } from '@/components/ui/DetailList';
import { BottomSheet, ContextMenu, DropdownSelect } from '@/components/ui/Overlays';
import { useAquaSense } from '@/context/AquaSenseContext';
import { calculateEstimatedReserveDays } from '@/services/simulationService';
import type { WaterEvent } from '@/types/aquasense';
import { formatDateTime, formatLiters, formatRelativeTime, getTimeGreeting } from '@/utils/formatters';

export default function HomeScreen() {
  const p = usePalette();
  const router = useRouter();
  const {
    state,
    activeTank,
    unreadAlertsCount,
    setSimulatorOpen,
    selectTank,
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

  const { tankConfig, tankState, events } = activeTank;
  const isOffline = tankState.sensorStatus === 'sin_conexion';
  const isArriving = tankState.supplyStatus === 'agua_llegando';
  const isFull = tankState.supplyStatus === 'tanque_lleno';
  const isLow = tankState.levelPct <= tankConfig.lowThresholdPct;
  const reserveDays = calculateEstimatedReserveDays(tankState.availableLiters, tankConfig.dailyConsumptionLiters);
  const recentEvents = events.slice(0, 3);

  const bars = useMemo(() => {
    const base = tankConfig.dailyConsumptionLiters;
    const mult = [0.84, 0.96, 0.78, 1.05, 0.92, 1.12, 1.0];
    const outflow = events.filter((e) => e.deltaLiters < 0).slice(0, 7).map((e) => Math.abs(e.deltaLiters));
    const values = mult.map((m, i) => (outflow[i] ? Math.round((outflow[i] + base * m) / 2) : Math.round(base * m)));
    const max = Math.max(...values, 1);
    return values.map((v, i) => ({ id: i, h: Math.max(24, Math.round((v / max) * 100)), today: i === values.length - 1 }));
  }, [events, tankConfig.dailyConsumptionLiters]);

  const SupplyIcon = isOffline ? WifiOff : isArriving ? Waves : isFull ? CheckCircle2 : DropletOff;
  const supplyLabel = isOffline ? 'Sensor desconectado' : isArriving ? 'Agua llegando' : isFull ? 'Tanque lleno' : 'Sin agua entrando';
  const dotColor = isOffline ? '#F59E0B' : isArriving ? '#00B8D9' : '#10B981';

  const quick = [
    { id: 'consumo', label: 'Consumo', icon: TrendingDown, disabled: isOffline, onPress: () => setConsumptionOpen(true) },
    { id: 'alertas', label: 'Alertas', icon: Bell, badge: unreadAlertsCount, onPress: () => router.navigate('/alerts') },
    { id: 'simular', label: 'Simular', icon: SlidersHorizontal, active: isArriving, onPress: () => setSimulatorOpen(true) },
    { id: 'tanque', label: 'Mi tanque', icon: Waves, onPress: () => router.push('/tank-details') },
  ];

  return (
    <Screen>
      {/* Saludo + selector de tanque */}
      <View style={{ gap: 2 }}>
        <Caption style={{ fontWeight: '500' }}>{getTimeGreeting()} · Modo demostración</Caption>
        <DropdownSelect
          title="Seleccionar tanque monitoreado"
          value={tankConfig.id}
          options={state.tanks.map((t) => ({
            id: t.tankConfig.id,
            label: t.tankConfig.name,
            subtitle: `${Math.round(t.tankState.levelPct)} % · ${formatLiters(t.tankState.availableLiters)} / ${formatLiters(t.tankConfig.capacityLiters)}`,
          }))}
          onChange={(id) => {
            selectTank(id);
            const target = state.tanks.find((t) => t.tankConfig.id === id);
            if (target) showToast({ message: `Mostrando ${target.tankConfig.name}`, variant: 'info' });
          }}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 28 }}>
          <Pressable onPress={() => setSimulatorOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dotColor }} />
            <Text style={{ fontSize: 12, fontWeight: '500', color: p.textSecondary }}>
              {isOffline ? 'Sensor simulado sin conexión' : 'Sensor simulado activo'}
            </Text>
          </Pressable>
          {isLow && !isOffline && (
            <Text style={{ fontSize: 12, fontWeight: '600', color: toneColor(p, 'amber') }}>
              Por debajo de {tankConfig.lowThresholdPct} %
            </Text>
          )}
        </View>
      </View>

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
            <Text style={{ fontSize: 13, fontWeight: '500', color: 'rgba(234,245,250,0.9)' }}>Agua disponible</Text>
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
              <AnimatedNumber
                value={tankState.availableLiters}
                formatter={(v) => `${Math.round(v).toLocaleString('en-US')} L`}
                style={{ fontSize: 38, fontWeight: '700', letterSpacing: -1, color: '#fff' }}
              />
              <Text style={{ marginTop: 6, fontSize: 13, color: 'rgba(234,245,250,0.8)' }}>
                de {tankConfig.capacityLiters.toLocaleString('en-US')} litros
              </Text>
              <View style={{ marginTop: 12, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }}>
                <Text style={{ fontSize: 12, fontWeight: '500', color: '#EAF5FA' }}>
                  Reserva aprox.{' '}
                  <Text style={{ fontWeight: '700', color: '#fff' }}>
                    {reserveDays !== null ? `~${reserveDays} ${reserveDays === 1 ? 'día' : 'días'}` : '—'}
                  </Text>
                </Text>
                <InfoHint
                  color="rgba(234,245,250,0.8)"
                  text="Cálculo orientativo según los litros disponibles y el consumo diario estimado. No es una medición garantizada."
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
              onPress={q.onPress}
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
                {q.badge ? <NotificationBadge count={q.badge} style={{ position: 'absolute', right: -4, top: -4 }} /> : null}
              </IconTile>
              <Text style={{ fontSize: 12, fontWeight: '500', color: p.textPrimary }}>{q.label}</Text>
            </Pressable>
          );
        })}
      </View>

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
              <Caption numberOfLines={1} style={{ fontWeight: '500' }}>Consumo diario</Caption>
              <Text style={{ fontSize: 10, fontWeight: '600', color: p.isDark ? '#00B8D9' : '#006DAD', backgroundColor: p.surfaceMuted, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' }}>
                Demo
              </Text>
            </View>
            <Text style={{ marginTop: 2, fontSize: 18, fontWeight: '700', letterSpacing: -0.3, color: p.textPrimary }}>
              {formatLiters(tankConfig.dailyConsumptionLiters)}
              <Text style={{ fontSize: 12, fontWeight: '500', color: p.textMuted }}> / día</Text>
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ height: 36, flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
              {bars.map((b) => (
                <View
                  key={b.id}
                  style={{ width: 6, height: `${b.h}%`, borderTopLeftRadius: 2, borderTopRightRadius: 2, backgroundColor: b.today ? p.accent : 'rgba(0,184,217,0.35)' }}
                />
              ))}
            </View>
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
