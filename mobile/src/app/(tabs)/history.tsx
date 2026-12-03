import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { AlertTriangle, CheckCircle2, ChevronRight, Clock, Droplets, MinusCircle, Wifi, WifiOff } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { AreaChart, type ChartPoint } from '@/components/ui/AreaChart';
import {
  Caption,
  Card,
  DividedList,
  EmptyState,
  Heading,
  IconTile,
  SectionTitle,
  SegmentedControl,
  toneColor,
  usePalette,
} from '@/components/ui/Base';
import { DetailList } from '@/components/ui/DetailList';
import { BottomSheet, DropdownSelect } from '@/components/ui/Overlays';
import { useAquaSense } from '@/context/AquaSenseContext';
import type { TimeRangeFilter, WaterEvent, WaterEventType } from '@/types/aquasense';
import { downsample } from '@/utils/downsample';
import { formatDateTime, formatDayMonth, formatLiters, formatTimeShort, getDateGroupLabel } from '@/utils/formatters';

type EventFilter = 'todos' | 'llegada' | 'consumo' | 'nivel_bajo' | 'tanque_lleno';

const EVENT_META: Record<WaterEventType, { icon: typeof Droplets; tone: 'accent' | 'amber' | 'green' | 'slate' | 'rose' }> = {
  llegada: { icon: Droplets, tone: 'accent' },
  consumo: { icon: MinusCircle, tone: 'slate' },
  nivel_bajo: { icon: AlertTriangle, tone: 'amber' },
  tanque_lleno: { icon: CheckCircle2, tone: 'green' },
  sensor_sin_conexion: { icon: WifiOff, tone: 'rose' },
  sensor_reconectado: { icon: Wifi, tone: 'green' },
  ajuste_manual: { icon: Clock, tone: 'slate' },
};

const DAY = 24 * 60 * 60 * 1000;

export default function HistoryScreen() {
  const p = usePalette();
  const { activeTank, setSimulatorOpen, refreshBackendHistory } = useAquaSense();
  const { tankConfig, readings, events } = activeTank;
  const [range, setRange] = useState<TimeRangeFilter>('7d');
  const params = useLocalSearchParams<{ filter?: string; t?: string }>();
  const [userFilter, setUserFilter] = useState<EventFilter | null>(null);
  const [seenT, setSeenT] = useState<string | undefined>(params.t);
  // Si llegamos desde un atajo (p. ej. "Turnos"), el parámetro manda hasta que el usuario elija otro filtro
  if (params.t !== seenT) {
    setSeenT(params.t);
    setUserFilter(null);
  }
  const paramFilter: EventFilter | null =
    params.filter === 'llegada' || params.filter === 'consumo' || params.filter === 'nivel_bajo' || params.filter === 'tanque_lleno'
      ? params.filter
      : null;
  const eventFilter: EventFilter = userFilter ?? paramFilter ?? 'todos';
  const setEventFilter = setUserFilter;
  const [selectedEvent, setSelectedEvent] = useState<WaterEvent | null>(null);
  const [backendIssue, setBackendIssue] = useState(false);

  // Tanque con sensor físico: el historial viene del backend (lecturas y llegadas del rango elegido). Si no responde,
  // se muestran los datos guardados en este celular y un aviso.
  const fromBackend = tankConfig.sensorMode === 'physical';
  useEffect(() => {
    if (!fromBackend) return;
    let alive = true;
    const hours = range === 'hoy' ? 24 : range === '7d' ? 24 * 7 : 24 * 30;
    void refreshBackendHistory(tankConfig.id, hours).then((ok) => {
      if (alive) setBackendIssue(!ok);
    });
    return () => {
      alive = false;
    };
  }, [fromBackend, tankConfig.id, range, refreshBackendHistory]);
  const [inspected, setInspected] = useState<number | null>(null);

  // Referencia = última lectura recibida (así el rango sigue al sensor y el cálculo es puro)
  const lastReadingMs = new Date(activeTank.tankState.lastReadingAt).getTime();
  const cutoff = range === 'hoy' ? lastReadingMs - DAY : range === '7d' ? lastReadingMs - 7 * DAY : lastReadingMs - 30 * DAY;

  const chartData = useMemo(
    () =>
      downsample(readings.filter((r) => new Date(r.timestamp).getTime() >= cutoff))
        .map((r) => ({
          label: range === 'hoy' ? formatTimeShort(r.timestamp) : formatDayMonth(r.timestamp),
          value: Math.round(r.levelPct),
          liters: r.liters,
          fullTime: formatDateTime(r.timestamp),
        })) as (ChartPoint & { liters: number; fullTime: string })[],
    [readings, cutoff, range]
  );

  const filteredEvents = useMemo(
    () =>
      events.filter((e) => {
        if (new Date(e.timestamp).getTime() < cutoff) return false;
        return eventFilter === 'todos' || e.type === eventFilter;
      }),
    [events, cutoff, eventFilter]
  );

  const groups = useMemo(() => {
    const out: { label: string; items: WaterEvent[] }[] = [];
    for (const evt of filteredEvents) {
      const label = getDateGroupLabel(evt.timestamp);
      const last = out[out.length - 1];
      if (last && last.label === label) last.items.push(evt);
      else out.push({ label, items: [evt] });
    }
    return out;
  }, [filteredEvents]);

  const summary = useMemo(() => {
    let inflow = 0;
    let out = 0;
    for (const e of filteredEvents) {
      if (e.deltaLiters > 0) inflow += e.deltaLiters;
      if (e.deltaLiters < 0) out += Math.abs(e.deltaLiters);
    }
    const avg = chartData.length ? Math.round(chartData.reduce((a, d) => a + d.value, 0) / chartData.length) : 0;
    return { inflow, out, avg };
  }, [filteredEvents, chartData]);

  const point = inspected !== null ? chartData[inspected] : undefined;

  return (
    <Screen>
      <View>
        <Heading>Historial</Heading>
        <Caption>{tankConfig.name} · Movimientos y lecturas {fromBackend ? 'del sensor' : 'simuladas'}</Caption>
      </View>

      <SegmentedControl
        value={range}
        onChange={(v) => {
          setRange(v);
          setInspected(null);
        }}
        options={[
          { id: 'hoy', label: 'Día' },
          { id: '7d', label: 'Semana' },
          { id: '30d', label: 'Mes' },
        ]}
      />

      <View style={{ gap: 6 }}>
        <Card padded={false} style={{ flexDirection: 'row', paddingVertical: 12 }}>
          {[
            { label: 'Entradas', value: `+${formatLiters(summary.inflow)}`, color: toneColor(p, 'green') },
            { label: 'Descensos', value: `-${formatLiters(summary.out)}`, color: p.textPrimary },
            { label: 'Promedio', value: `${summary.avg} %`, color: p.accent },
          ].map((s, i) => (
            <View key={s.label} style={{ flex: 1, paddingHorizontal: 12, borderLeftWidth: i ? 0.5 : 0, borderColor: p.border }}>
              <Caption style={{ fontWeight: '500' }}>{s.label}</Caption>
              <Text style={{ marginTop: 2, fontSize: 15, fontWeight: '700', color: s.color }}>{s.value}</Text>
            </View>
          ))}
        </Card>
        <Caption style={{ paddingHorizontal: 4, fontSize: 11 }}>
          Cifras estimadas a partir de variaciones del nivel, no de un caudalímetro físico.
        </Caption>
        {fromBackend && backendIssue ? (
          <Caption style={{ paddingHorizontal: 4, fontSize: 11, color: toneColor(p, 'amber'), fontWeight: '600' }}>
            Sin conexión con el backend: se muestran los datos guardados en este celular.
          </Caption>
        ) : null}
      </View>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <SectionTitle>Evolución del nivel (%)</SectionTitle>
            <Caption>Toca o desliza para consultar una lectura</Caption>
          </View>
          <Text style={{ fontSize: 12, fontWeight: '600', color: toneColor(p, 'amber'), backgroundColor: 'rgba(245,158,11,0.12)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' }}>
            Mín. {tankConfig.lowThresholdPct} %
          </Text>
        </View>
        {chartData.length === 0 ? (
          <View style={{ height: 200, alignItems: 'center', justifyContent: 'center' }}>
            <Caption>Sin lecturas en este rango.</Caption>
          </View>
        ) : (
          <AreaChart
            data={chartData}
            height={208}
            yTicks={[0, 25, 50, 75, 100]}
            thresholdPct={tankConfig.lowThresholdPct}
            selectedIndex={inspected}
            onSelect={(_, i) => setInspected(i)}
          />
        )}
        {point && (
          <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, backgroundColor: p.surfaceMuted, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: p.textPrimary }}>
                Lectura: {point.value} % · {formatLiters(point.liters)}
              </Text>
              <Caption>{point.fullTime}</Caption>
            </View>
            <Pressable onPress={() => setInspected(null)} style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: p.accent }}>Ocultar</Text>
            </Pressable>
          </View>
        )}
      </Card>

      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <SectionTitle>Movimientos</SectionTitle>
          <DropdownSelect
            compact
            title="Filtrar tipo de evento"
            value={eventFilter}
            onChange={setEventFilter}
            options={[
              { id: 'todos', label: 'Todos los eventos' },
              { id: 'llegada', label: 'Llegada de agua' },
              { id: 'consumo', label: 'Consumo' },
              { id: 'nivel_bajo', label: 'Nivel bajo' },
              { id: 'tanque_lleno', label: 'Tanque lleno' },
            ]}
          />
        </View>

        {groups.length === 0 ? (
          <EmptyState
            icon={<Clock size={24} color={p.accent} />}
            title="Sin movimientos registrados"
            description="No se encontraron eventos para este filtro. Prueba otro período o genera eventos en el simulador."
            actionLabel="Abrir simulador"
            onAction={() => setSimulatorOpen(true)}
          />
        ) : (
          groups.map((group) => (
            <View key={group.label} style={{ gap: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: p.textMuted, textTransform: 'capitalize' }}>{group.label}</Text>
              <DividedList>
                {group.items.map((evt) => {
                  const meta = EVENT_META[evt.type] ?? EVENT_META.ajuste_manual;
                  const Icon = meta.icon;
                  const pos = evt.deltaLiters > 0;
                  const neg = evt.deltaLiters < 0;
                  return (
                    <Pressable
                      key={evt.id}
                      accessibilityRole="button"
                      onPress={() => setSelectedEvent(evt)}
                      style={({ pressed }) => ({ minHeight: 60, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.75 : 1 })}
                    >
                      <IconTile tone={meta.tone}>
                        <Icon size={18} color={toneColor(p, meta.tone)} />
                      </IconTile>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: p.textPrimary }}>{evt.title}</Text>
                        <Caption>
                          {formatTimeShort(evt.timestamp)} · Nivel {Math.round(evt.levelPctAfter)} %
                        </Caption>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: pos ? toneColor(p, 'green') : neg ? p.textPrimary : p.textMuted }}>
                          {pos ? '+' : ''}
                          {evt.deltaLiters !== 0 ? `${evt.deltaLiters} L` : '—'}
                        </Text>
                        {evt.deltaPct !== 0 && (
                          <Caption>
                            {evt.deltaPct > 0 ? '+' : ''}
                            {Math.round(evt.deltaPct)} %
                          </Caption>
                        )}
                      </View>
                      <ChevronRight size={16} color={p.textMuted} />
                    </Pressable>
                  );
                })}
              </DividedList>
            </View>
          ))
        )}
      </View>

      <BottomSheet open={Boolean(selectedEvent)} onClose={() => setSelectedEvent(null)} title={selectedEvent?.title ?? ''} subtitle="Detalle del movimiento">
        {selectedEvent && (
          <View style={{ gap: 14, paddingBottom: 8 }}>
            <Text style={{ fontSize: 14, lineHeight: 21, color: p.textSecondary }}>{selectedEvent.description}</Text>
            <DetailList
              rows={[
                { label: 'Fecha y hora', value: formatDateTime(selectedEvent.timestamp) },
                { label: 'Nivel', value: `${Math.round(selectedEvent.levelPctBefore)} % → ${Math.round(selectedEvent.levelPctAfter)} %`, strong: true },
                { label: 'Volumen', value: `${formatLiters(selectedEvent.litersBefore)} → ${formatLiters(selectedEvent.litersAfter)}`, strong: true },
                { label: 'Variación', value: `${selectedEvent.deltaLiters > 0 ? '+' : ''}${selectedEvent.deltaLiters} L` },
              ]}
            />
          </View>
        )}
      </BottomSheet>
    </Screen>
  );
}
