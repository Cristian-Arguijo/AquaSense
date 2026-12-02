import React, { useMemo, useState } from 'react';
import { Redirect } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { Caption, Card, Heading, PrimaryButton, SecondaryButton, usePalette } from '@/components/ui/Base';
import { usePipas } from '@/context/PipasContext';

export default function ProviderDemo() {
  const p = usePalette();
  const { requests, simulateProviderAdvance, respondToRequest, cancelRequest } = usePipas();
  const [busy, setBusy] = useState('');
  const month = new Date().getMonth();
  const year = new Date().getFullYear();
  const confirmed = useMemo(() => requests.filter((request) => {
    const time = new Date(request.confirmedAt ?? request.updatedAt);
    return request.status === 'confirmada' && time.getMonth() === month && time.getFullYear() === year;
  }), [requests, month, year]);
  if (!__DEV__) return <Redirect href="/pipas" />;

  const perform = async (id: string, operation: () => Promise<unknown>) => {
    setBusy(id);
    try { await operation(); } finally { setBusy(''); }
  };

  return (
    <Screen>
      <Heading>Panel de proveedor · Demo</Heading>
      <Caption>Solicitudes, perfil y corte mensual simulado</Caption>
      <Card style={{ gap: 8 }}>
        <Text style={{ fontWeight: '700', color: p.textPrimary }}>PP-03 · Perfil</Text>
        <Text style={{ color: p.textSecondary }}>Pipas del Centro · Zona Centro · Capacidades 2,500 y 5,000 L · Horario 7:00 a. m.–6:00 p. m.</Text>
      </Card>
      <Card style={{ gap: 8 }}>
        <Text style={{ fontWeight: '700', color: p.textPrimary }}>PP-04 · Reporte del mes</Text>
        <Text style={{ color: p.textSecondary }}>Pedidos confirmados: {confirmed.length}</Text>
        <Text style={{ fontSize: 18, fontWeight: '800', color: p.accent }}>Comisión a liquidar: L {(confirmed.length * 60).toLocaleString('es-HN')}</Text>
        <Caption>L 60 por cada pedido confirmado.</Caption>
      </Card>
      <Heading>PP-01 · Solicitudes recibidas</Heading>
      {requests.length === 0 ? <Card><Text style={{ color: p.textSecondary }}>Aún no hay solicitudes.</Text></Card> : requests.map((request) => (
        <Card key={request.id} style={{ gap: 8 }}>
          <Text style={{ fontWeight: '700', color: p.textPrimary }}>{request.tankName} · {request.liters.toLocaleString('es-HN')} L</Text>
          <Text style={{ color: p.textSecondary }}>{request.colony} · {request.reference}</Text>
          <Caption>{request.asap ? 'Lo antes posible' : `${request.desiredDate} · ${request.timeSlot}`} · {request.status}</Caption>
          {request.status === 'enviada' && <View style={{ flexDirection: 'row', gap: 8 }}>
            <PrimaryButton disabled={busy === request.id} label="Aceptar" style={{ flex: 1 }} onPress={() => void perform(request.id, () => respondToRequest(request.id, true))} />
            <SecondaryButton disabled={busy === request.id} label="Rechazar" style={{ flex: 1 }} onPress={() => void perform(request.id, () => respondToRequest(request.id, false))} />
          </View>}
          {request.status === 'aceptada' && <View style={{ gap: 8 }}>
            <PrimaryButton disabled={busy === request.id} label="Marcar en camino" onPress={() => void perform(request.id, () => simulateProviderAdvance(request.id))} />
            <SecondaryButton disabled={busy === request.id} label="Cancelar antes de salir" onPress={() => void perform(request.id, () => cancelRequest(request.id))} />
          </View>}
          {request.status === 'en_camino' && <PrimaryButton disabled={busy === request.id} label="Marcar entregada" onPress={() => void perform(request.id, () => simulateProviderAdvance(request.id))} />}
        </Card>
      ))}
    </Screen>
  );
}
