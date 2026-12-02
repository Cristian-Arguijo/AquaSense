import React, { useEffect, useState } from 'react';
import { Alert, Linking, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Phone, TriangleAlert } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Caption, Card, Heading, PrimaryButton, SecondaryButton, usePalette } from '@/components/ui/Base';
import { DisclaimerBanner, RequestStatusTimeline, STATUS_LABEL } from '@/components/pipas/PipaComponents';
import { usePipas } from '@/context/PipasContext';
import { pipasService } from '@/services/pipas/pipasService';
import type { Provider } from '@/types/pipa';

const CONTACTABLE = ['aceptada', 'en_camino', 'entregada', 'confirmada'];

export default function RequestDetails() {
  const p = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const ctx = usePipas();
  const request = ctx.requests.find((item) => item.id === id) ?? null;
  const [provider, setProvider] = useState<Provider | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!request) return;
    let active = true;
    void pipasService.getProvider(request.providerId).then((item) => { if (active) setProvider(item); });
    return () => { active = false; };
  }, [request]);

  useEffect(() => {
    const initial = setTimeout(() => setNow(Date.now()), 0);
    const interval = setInterval(() => setNow(Date.now()), 60_000);
    return () => { clearTimeout(initial); clearInterval(interval); };
  }, []);

  const act = async (operation: () => Promise<unknown>) => {
    setBusy(true); setError('');
    try { await operation(); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo completar esta acción.'); }
    finally { setBusy(false); }
  };

  if (!ctx.hydrated) return <Screen><Heading>Estado de solicitud</Heading><Caption>Cargando pedido…</Caption></Screen>;
  if (!request) return <Screen><Heading>No encontramos este pedido</Heading><SecondaryButton label="Ver mis pedidos" onPress={() => router.replace('/pipas/history')} /></Screen>;

  const accepted = CONTACTABLE.includes(request.status);
  const overdue = request.status === 'entregada' && Boolean(request.deliveredAt) && now > 0 && now - new Date(request.deliveredAt!).getTime() > 48 * 60 * 60 * 1000;

  return (
    <Screen>
      <Heading>Estado de tu solicitud</Heading>
      <Caption>Pedido {request.id}</Caption>
      <Card style={{ gap: 6 }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: p.textPrimary }}>{request.providerName}</Text>
        <Text style={{ color: p.textSecondary }}>{request.liters.toLocaleString('es-HN')} L · {request.tankName}</Text>
        <Text style={{ color: p.textSecondary }}>{request.colony} · {request.reference}</Text>
        <Text style={{ color: p.textSecondary }}>{request.asap ? 'Lo antes posible' : `${request.desiredDate} · ${request.timeSlot}`}</Text>
        <Text style={{ color: p.accent, fontWeight: '700' }}>{STATUS_LABEL[request.status]}</Text>
        {!!request.problem && <Caption>Problema reportado: {request.problem}</Caption>}
      </Card>

      <RequestStatusTimeline request={request} />
      <DisclaimerBanner />

      {request.status === 'entregada' && (
        <Card style={{ gap: 8, backgroundColor: overdue ? '#FEF3C7' : p.surface }}>
          <Text style={{ fontWeight: '700', color: overdue ? '#92400E' : p.textPrimary }}>
            {overdue ? 'Recordatorio: esta entrega lleva más de 48 horas pendiente de tu ratificación.' : 'Cuando hayas revisado la entrega, confírmala aquí.'}
          </Text>
          <PrimaryButton label="Confirmar entrega" disabled={busy} onPress={() => void act(() => ctx.confirmDelivery(request.id))} />
        </Card>
      )}

      {accepted && provider && (
        <Card style={{ gap: 10 }}>
          <Text style={{ fontWeight: '700', color: p.textPrimary }}>Contacto del proveedor</Text>
          <Text style={{ color: p.textSecondary }}>{provider.phone}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <SecondaryButton label="Llamar" icon={<Phone size={15} color={p.accent} />} style={{ flex: 1 }} onPress={() => void Linking.openURL(`tel:${provider.phone}`)} />
            <PrimaryButton label="WhatsApp" style={{ flex: 1 }} onPress={() => void Linking.openURL(`https://wa.me/${provider.phone.replace(/\D/g, '')}`)} />
          </View>
        </Card>
      )}

      {request.status === 'entregada' && !reporting && <SecondaryButton label="Reportar problema" icon={<TriangleAlert size={16} color="#B45309" />} onPress={() => setReporting(true)} />}
      {reporting && (
        <Card style={{ gap: 8 }}>
          <Text style={{ fontWeight: '700', color: p.textPrimary }}>¿Qué problema ocurrió?</Text>
          <TextInput value={reason} onChangeText={setReason} multiline placeholder="Cuéntanos brevemente" placeholderTextColor={p.textMuted} style={{ minHeight: 84, padding: 12, borderRadius: 12, backgroundColor: p.surfaceMuted, color: p.textPrimary, textAlignVertical: 'top' }} />
          <PrimaryButton label="Enviar reporte" disabled={!reason.trim() || busy} onPress={() => void act(async () => { await ctx.reportProblem(request.id, reason); setReporting(false); setReason(''); })} />
          <SecondaryButton label="Volver" onPress={() => setReporting(false)} />
        </Card>
      )}

      {request.status === 'enviada' && <SecondaryButton label="Cancelar solicitud" disabled={busy} onPress={() => Alert.alert('¿Cancelar solicitud?', 'El proveedor todavía no la ha aceptado.', [{ text: 'Seguir esperando', style: 'cancel' }, { text: 'Cancelar solicitud', style: 'destructive', onPress: () => void act(() => ctx.cancelRequest(request.id)) }])} />}
      {request.status === 'confirmada' && !request.rating && <PrimaryButton label="Calificar proveedor" onPress={() => router.push(`/pipas/rate/${request.id}`)} />}
      {request.rating && <Card><Text style={{ fontWeight: '700', color: p.textPrimary }}>Tu calificación</Text><Text style={{ color: p.textSecondary }}>{request.rating.stars} de 5 estrellas · {request.rating.fulfilled ? 'Cumplió con el pedido' : 'No cumplió con el pedido'}</Text>{!!request.rating.comment && <Caption>{request.rating.comment}</Caption>}</Card>}

      {__DEV__ && (
        <Card style={{ gap: 8 }}>
          <Caption>Prueba de desarrollo</Caption>
          <PrimaryButton label={busy ? 'Actualizando…' : 'Simular respuesta del proveedor'} disabled={busy || !['enviada', 'aceptada', 'en_camino'].includes(request.status)} onPress={() => void act(() => ctx.simulateProviderAdvance(request.id))} />
          <Caption>Avanza un estado cada vez. Pipas La Esperanza rechaza las solicitudes automáticamente.</Caption>
          <SecondaryButton label="Abrir panel de proveedor demo" onPress={() => router.push('/pipas/provider-demo')} />
        </Card>
      )}
      {!!error && <Text style={{ color: '#B91C1C' }}>{error}</Text>}
    </Screen>
  );
}
