import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2, DropletOff, Radio, Settings, Sliders, Waves, WifiOff } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { TankVisualization } from '@/components/tank/TankVisualization';
import { AreaChart, type ChartPoint } from '@/components/ui/AreaChart';
import {
  Accordion,
  Caption,
  Card,
  Divider,
  IconButton,
  PrimaryButton,
  SectionTitle,
  Slider,
  usePalette,
} from '@/components/ui/Base';
import { BottomSheet } from '@/components/ui/Overlays';
import { useAquaSense } from '@/context/AquaSenseContext';
import { calculateEstimatedReserveDays } from '@/services/simulationService';
import { formatDateTime, formatLiters, formatTimeShort } from '@/utils/formatters';
import { LowReserveBanner } from '@/components/pipas/LowReserveBanner';

export default function TankDetailsScreen() {
  const p = usePalette();
  const router = useRouter();
  const { activeTank, setSimulatorOpen, updateTankConfig, showToast } = useAquaSense();
  const { tankConfig, tankState, readings } = activeTank;
  const [thresholdOpen, setThresholdOpen] = useState(false);
  const [draft, setDraft] = useState(tankConfig.lowThresholdPct);
  const [inspected, setInspected] = useState<number | null>(null);

  const isOffline = tankState.sensorStatus === 'sin_conexion';
  const isArriving = tankState.supplyStatus === 'agua_llegando';
  const isFull = tankState.supplyStatus === 'tanque_lleno';
  const reserveDays = calculateEstimatedReserveDays(tankState.availableLiters, tankConfig.dailyConsumptionLiters);

  const chartData = useMemo(() => {
    const cutoff = new Date(tankState.lastReadingAt).getTime() - 48 * 60 * 60 * 1000;
    return readings
      .filter((r) => new Date(r.timestamp).getTime() >= cutoff)
      .map((r) => ({
        label: formatTimeShort(r.timestamp),
        value: Math.round(r.levelPct),
        liters: r.liters,
        fullTime: formatDateTime(r.timestamp),
      })) as (ChartPoint & { liters: number; fullTime: string })[];
  }, [readings, tankState.lastReadingAt]);
  const point = inspected !== null ? chartData[inspected] : undefined;

  const goSettings = () => router.replace('/settings');

  const rows: { label: string; node: React.ReactNode; onPress?: () => void }[] = [
    { label: 'Capacidad total', node: <Value>{formatLiters(tankConfig.capacityLiters)}</Value> },
    { label: 'Nivel disponible', node: <Value>{Math.round(tankState.levelPct)} % · {formatLiters(tankState.availableLiters)}</Value> },
    {
      label: 'Umbral mínimo',
      onPress: () => {
        setDraft(tankConfig.lowThresholdPct);
        setThresholdOpen(true);
      },
      node: <Value color={p.accent}>{tankConfig.lowThresholdPct} % · Editar</Value>,
    },
    {
      label: 'Reserva estimada',
      node: (
        <View style={{ alignItems: 'flex-end' }}>
          <Value>{reserveDays !== null ? `~${reserveDays} ${reserveDays === 1 ? 'día' : 'días'}` : '—'}</Value>
          <Caption>Estimación ({formatLiters(tankConfig.dailyConsumptionLiters)}/día)</Caption>
        </View>
      ),
    },
    { label: 'Última lectura', node: <Value>{formatDateTime(tankState.lastReadingAt)}</Value> },
    { label: 'Sensor simulado', node: <Value>{tankConfig.sensorId}</Value> },
  ];

  const StatusIcon = isOffline ? WifiOff : isArriving ? Waves : isFull ? CheckCircle2 : DropletOff;
  const statusColor = isOffline ? '#F59E0B' : isArriving ? p.accent : isFull ? '#10B981' : p.textMuted;

  return (
    <Screen header={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Pressable accessibilityRole="button" onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/(tabs)'); }} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 12 }}>
          <ArrowLeft size={18} color={p.accent} />
          <Text style={{ fontSize: 14, fontWeight: '600', color: p.accent }}>Inicio</Text>
        </Pressable>
        <Text numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: p.textPrimary }}>
          {tankConfig.name}
        </Text>
        <IconButton label="Ir a ajustes del tanque" onPress={goSettings}>
          <Settings size={18} color={p.textPrimary} />
        </IconButton>
      </View>

      <Card style={{ padding: 20 }}>
        <TankVisualization
          size="expanded"
          levelPct={tankState.levelPct}
          availableLiters={tankState.availableLiters}
          capacityLiters={tankConfig.capacityLiters}
          lowThresholdPct={tankConfig.lowThresholdPct}
          supplyStatus={tankState.supplyStatus}
          sensorStatus={tankState.sensorStatus}
          tankType={tankConfig.type}
        />
        <View style={{ marginTop: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, backgroundColor: p.surfaceMuted, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <StatusIcon size={18} color={statusColor} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: p.textPrimary }}>
                {isOffline ? 'Sensor simulado desconectado' : isArriving ? 'Agua llegando al tanque' : isFull ? 'Tanque lleno al 100 %' : 'Sin agua entrando'}
              </Text>
              <Caption>{tankConfig.locationLabel}</Caption>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => setSimulatorOpen(true)}
            style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, borderRadius: 12, backgroundColor: p.surface }}
          >
            <Sliders size={14} color={p.accent} />
            <Text style={{ fontSize: 12, fontWeight: '600', color: p.accent }}>Simular</Text>
          </Pressable>
        </View>
      </Card>

      {tankState.levelPct <= tankConfig.lowThresholdPct
        ? <LowReserveBanner days={reserveDays} onRequest={() => router.push({ pathname: '/pipas/new-request', params: { tankId: tankConfig.id } })} />
        : <PrimaryButton label="Pedir pipa" onPress={() => router.push({ pathname: '/pipas/new-request', params: { tankId: tankConfig.id } })} />}

      <Card style={{ paddingVertical: 4 }}>
        {rows.map((r, i) => {
          const content = (
            <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {r.label === 'Sensor simulado' && <Radio size={14} color={p.textMuted} />}
                <Text style={{ fontSize: 14, color: p.textMuted }}>{r.label}</Text>
              </View>
              {r.node}
            </View>
          );
          return (
            <View key={r.label}>
              {i > 0 && <Divider />}
              {r.onPress ? (
                <Pressable accessibilityRole="button" onPress={r.onPress}>
                  {content}
                </Pressable>
              ) : (
                content
              )}
            </View>
          );
        })}
      </Card>

      <Accordion title="Cómo se estima tu reserva" subtitle="Fórmula y parámetros simulados">
        <Text style={{ fontSize: 12, lineHeight: 18, color: p.textSecondary }}>
          La reserva aproximada divide los litros disponibles actuales ({formatLiters(tankState.availableLiters)}) entre el consumo diario estimado configurado ({formatLiters(tankConfig.dailyConsumptionLiters)}/día). Es un cálculo orientativo y puede variar según el uso real del hogar.
        </Text>
      </Accordion>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <SectionTitle>Actividad reciente (48 h)</SectionTitle>
          <Caption>Tendencia simulada</Caption>
        </View>
        <AreaChart
          data={chartData}
          height={160}
          yTicks={[0, 50, 100]}
          selectedIndex={inspected}
          onSelect={(_, i) => setInspected(i)}
        />
        {point && (
          <View style={{ marginTop: 10, backgroundColor: p.surfaceMuted, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: p.textPrimary }}>
              {point.value} % · {formatLiters(point.liters)}
            </Text>
            <Caption>{point.fullTime}</Caption>
          </View>
        )}
      </Card>

      <Pressable
        accessibilityRole="button"
        onPress={goSettings}
        style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, borderWidth: 0.5, borderColor: p.border, backgroundColor: p.surface, opacity: pressed ? 0.8 : 1 })}
      >
        <Settings size={16} color={p.textPrimary} />
        <Text style={{ fontSize: 14, fontWeight: '600', color: p.textPrimary }}>Configurar tanque</Text>
      </Pressable>

      <BottomSheet open={thresholdOpen} onClose={() => setThresholdOpen(false)} title="Umbral de nivel bajo" subtitle={tankConfig.name}>
        <View style={{ gap: 14, paddingBottom: 8 }}>
          <Caption>Recibirás una alerta cuando el nivel de agua descienda por debajo de este porcentaje.</Caption>
          <Slider label="Límite mínimo" value={draft} min={5} max={50} step={5} onChange={setDraft} />
          <PrimaryButton
            label="Guardar umbral"
            onPress={() => {
              updateTankConfig({ lowThresholdPct: draft });
              setThresholdOpen(false);
              showToast({ message: `Umbral mínimo actualizado a ${draft} %.`, variant: 'success' });
            }}
          />
        </View>
      </BottomSheet>
    </Screen>
  );
}

const Value: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color }) => {
  const p = usePalette();
  return <Text style={{ flexShrink: 1, textAlign: 'right', fontSize: 14, fontWeight: '600', color: color ?? p.textPrimary }}>{children}</Text>;
};
