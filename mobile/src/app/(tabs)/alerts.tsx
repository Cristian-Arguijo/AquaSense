import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AlertTriangle, BellOff, Check, CheckCheck, CheckCircle2, Droplets, Eye, WifiOff } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import {
  Caption,
  DividedList,
  EmptyState,
  FilterChip,
  Heading,
  IconTile,
  PrimaryButton,
  SecondaryButton,
  toneColor,
  usePalette,
} from '@/components/ui/Base';
import { DetailList } from '@/components/ui/DetailList';
import { BottomSheet, ContextMenu } from '@/components/ui/Overlays';
import { useAquaSense } from '@/context/AquaSenseContext';
import type { AlertItem, AlertType } from '@/types/aquasense';
import { formatDateTime, formatTimeShort, getDateGroupLabel } from '@/utils/formatters';
import { calculateEstimatedReserveDays } from '@/services/simulationService';

type AlertFilter = 'todas' | 'no_leidas' | AlertType;

const VISUALS: Record<AlertType, { icon: typeof Droplets; tone: 'accent' | 'amber' | 'green' | 'slate' }> = {
  llegada: { icon: Droplets, tone: 'accent' },
  nivel_bajo: { icon: AlertTriangle, tone: 'amber' },
  tanque_lleno: { icon: CheckCircle2, tone: 'green' },
  sensor_sin_conexion: { icon: WifiOff, tone: 'slate' },
};

export default function AlertsScreen() {
  const p = usePalette();
  const { activeTank, unreadAlertsCount, markAlertRead, markAlertUnread, markAllAlertsRead, setSimulatorOpen } =
    useAquaSense();
  const [filter, setFilter] = useState<AlertFilter>('todas');
  const [selected, setSelected] = useState<AlertItem | null>(null);

  const filtered = useMemo(
    () =>
      activeTank.alerts.filter((a) => {
        if (filter === 'todas') return true;
        if (filter === 'no_leidas') return !a.read;
        return a.type === filter;
      }),
    [activeTank.alerts, filter]
  );

  const groups = useMemo(() => {
    const out: { label: string; items: AlertItem[] }[] = [];
    for (const item of filtered) {
      const label = getDateGroupLabel(item.timestamp);
      const last = out[out.length - 1];
      if (last && last.label === label) last.items.push(item);
      else out.push({ label, items: [item] });
    }
    return out;
  }, [filtered]);

  const chips: { id: AlertFilter; label: string; count?: number }[] = [
    { id: 'todas', label: 'Todas', count: activeTank.alerts.length },
    { id: 'no_leidas', label: 'No leídas', count: unreadAlertsCount },
    { id: 'llegada', label: 'Llegada de agua' },
    { id: 'nivel_bajo', label: 'Nivel bajo' },
    { id: 'tanque_lleno', label: 'Tanque lleno' },
    { id: 'sensor_sin_conexion', label: 'Sensor' },
  ];

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Heading>Alertas</Heading>
          <Caption>
            {unreadAlertsCount} {unreadAlertsCount === 1 ? 'pendiente' : 'pendientes'} · {activeTank.tankConfig.name}
          </Caption>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={unreadAlertsCount === 0}
          onPress={markAllAlertsRead}
          style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, borderRadius: 12, borderWidth: 0.5, borderColor: p.border, backgroundColor: p.surface, opacity: unreadAlertsCount === 0 ? 0.45 : 1 }}
        >
          <CheckCheck size={14} color={p.accent} />
          <Text style={{ fontSize: 12, fontWeight: '600', color: p.accent }}>Marcar todas</Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ flexGrow: 0 }}>
        {chips.map((c) => (
          <FilterChip key={c.id} label={c.label} count={c.count} active={filter === c.id} onPress={() => setFilter(c.id)} />
        ))}
      </ScrollView>

      {groups.length === 0 ? (
        <EmptyState
          icon={<BellOff size={24} color={p.accent} />}
          title="Sin notificaciones aquí"
          description="No hay alertas registradas para este filtro. Puedes probar eventos en el simulador para generar nuevas notificaciones."
          actionLabel="Abrir simulador"
          onAction={() => setSimulatorOpen(true)}
        />
      ) : (
        groups.map((group) => (
          <View key={group.label} style={{ gap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: p.textMuted, textTransform: 'capitalize' }}>{group.label}</Text>
            <DividedList>
              {group.items.map((alert) => {
                const v = VISUALS[alert.type];
                const Icon = v.icon;
                return (
                  <View key={alert.id} style={{ flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 8 }}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setSelected(alert)}
                      style={({ pressed }) => ({ flex: 1, flexDirection: 'row', gap: 12, paddingTop: 4, opacity: pressed ? 0.75 : 1 })}
                    >
                      <View>
                        <IconTile tone={v.tone}>
                          <Icon size={18} color={toneColor(p, v.tone)} />
                        </IconTile>
                        {!alert.read && (
                          <View
                            accessibilityLabel="No leída"
                            style={{ position: 'absolute', right: -2, top: -2, width: 11, height: 11, borderRadius: 6, backgroundColor: p.accent, borderWidth: 2, borderColor: p.canvas }}
                          />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                          <Text style={{ flex: 1, fontSize: 14, fontWeight: alert.read ? '500' : '700', color: alert.read ? p.textSecondary : p.textPrimary }}>
                            {alert.title}
                          </Text>
                          <Caption>{formatTimeShort(alert.timestamp)}</Caption>
                        </View>
                        <Caption style={{ marginTop: 2 }}>{alert.description}</Caption>
                      </View>
                    </Pressable>
                    <ContextMenu
                      label={`Opciones para ${alert.title}`}
                      items={[
                        alert.read
                          ? { id: 'unread', label: 'Marcar como no leída', icon: <Check size={18} color="#94A3B8" />, onSelect: () => markAlertUnread(alert.id) }
                          : { id: 'read', label: 'Marcar como leída', icon: <Check size={18} color="#10B981" />, onSelect: () => markAlertRead(alert.id) },
                        { id: 'details', label: 'Ver detalle', icon: <Eye size={18} color="#006DAD" />, onSelect: () => setSelected(alert) },
                      ]}
                    />
                  </View>
                );
              })}
            </DividedList>
          </View>
        ))
      )}

      <BottomSheet open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.title ?? ''} subtitle="Detalle de notificación">
        {selected && (
          <View style={{ gap: 14, paddingBottom: 8 }}>
            <Text style={{ fontSize: 14, lineHeight: 21, color: p.textSecondary }}>{selected.description}</Text>
            <DetailList
              rows={[
                { label: 'Estado', value: selected.read ? 'Leída' : 'Pendiente', strong: true },
                { label: 'Fecha y hora', value: formatDateTime(selected.timestamp) },
                { label: 'Tanque', value: activeTank.tankConfig.name },
              ]}
            />
            {selected.type === 'nivel_bajo' && (
              <>
                <Caption>Reserva estimada: {calculateEstimatedReserveDays(activeTank.tankState.availableLiters, activeTank.tankConfig.dailyConsumptionLiters) ?? '—'} días restantes.</Caption>
                <SecondaryButton label="Solicitar pipa" onPress={() => { setSelected(null); router.push({ pathname: '/pipas/new-request', params: { tankId: activeTank.tankConfig.id } }); }} />
              </>
            )}
            {!selected.read && (
              <PrimaryButton
                label="Marcar como leída"
                onPress={() => {
                  markAlertRead(selected.id);
                  setSelected(null);
                }}
              />
            )}
          </View>
        )}
      </BottomSheet>
    </Screen>
  );
}
