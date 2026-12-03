import React from 'react';
import { Text } from 'react-native';
import { BottomSheet } from '@/components/ui/Overlays';
import { usePalette } from '@/components/ui/Base';
import { useAds } from '@/context/AdsContext';

export const AD_DISCLOSURE_TEXT =
  'Los anuncios de AquaSense se muestran según la categoría y la zona general, como Tegucigalpa y Comayagüela. No compartimos tus datos personales ni los datos de tu tanque con los anunciantes. CopanByte no es responsable de los productos o servicios anunciados.';

export const AdDisclosureSheet: React.FC = () => {
  const p = usePalette();
  const { disclosureOpen, setDisclosureOpen } = useAds();
  return (
    <BottomSheet open={disclosureOpen} onClose={() => setDisclosureOpen(false)} title="¿Por qué veo este anuncio?">
      <Text style={{ fontSize: 14, lineHeight: 21, color: p.textSecondary, paddingBottom: 8 }}>{AD_DISCLOSURE_TEXT}</Text>
    </BottomSheet>
  );
};
