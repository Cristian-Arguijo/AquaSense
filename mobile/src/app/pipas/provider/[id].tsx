import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/layout/Screen';
import { Caption, Card, Heading, PrimaryButton, SecondaryButton, usePalette } from '@/components/ui/Base';
import { RatingStars } from '@/components/pipas/PipaComponents';
import { pipasService } from '@/services/pipas/pipasService';
import type { Provider } from '@/types/pipa';

export default function ProviderDetails() {
  const p = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [provider, setProvider] = useState<Provider | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { void pipasService.getProvider(id).then(setProvider).finally(() => setLoaded(true)); }, [id]);

  if (!provider) return <Screen><Caption>{loaded ? 'No encontramos este proveedor.' : 'Cargando proveedor…'}</Caption><SecondaryButton label="Volver a proveedores" onPress={() => router.replace('/pipas')} /></Screen>;
  return (
    <Screen>
      <Heading>{provider.name}</Heading>
      <Caption>{provider.coverage.join(' · ')}</Caption>
      <Card style={{ gap: 10 }}>
        <Text style={{ color: p.textPrimary, fontWeight: '700' }}>Capacidades: {provider.capacitiesLiters.map((n) => `${n.toLocaleString('es-HN')} L`).join(' · ')}</Text>
        <Text style={{ color: p.textSecondary }}>{provider.priceReference}</Text>
        <Caption>Precios referenciales publicados por el proveedor. Acuerda el precio final directamente con él.</Caption>
        <Text style={{ color: p.textSecondary }}>Horario: {provider.hours}</Text>
        <Text style={{ color: provider.available ? '#15803D' : '#B45309', fontWeight: '700' }}>{provider.available ? 'Disponible' : 'No disponible por ahora'}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><RatingStars value={Math.round(provider.rating)} /><Text style={{ fontWeight: '700', color: p.textPrimary }}>{provider.rating} ({provider.reviewCount})</Text></View>
      </Card>
      <Heading>Opiniones</Heading>
      {provider.comments.map((comment, index) => <Card key={`${comment.author}-${index}`} style={{ gap: 6 }}><Text style={{ fontWeight: '700', color: p.textPrimary }}>{comment.author}</Text><RatingStars value={comment.rating} /><Text style={{ color: p.textSecondary }}>{comment.text}</Text></Card>)}
      <PrimaryButton disabled={!provider.available} label="Solicitar pipa" onPress={() => router.push({ pathname: '/pipas/new-request', params: { providerId: provider.id } })} />
    </Screen>
  );
}
