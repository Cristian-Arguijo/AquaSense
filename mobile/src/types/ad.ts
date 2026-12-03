export type AdPlacement = 'dashboard_banner' | 'pipas_card';
export type AdCategory = 'plomeria' | 'tanques' | 'filtracion' | 'bombas' | 'pipas';
export type AdArtKind = 'tank' | 'cistern' | 'filter' | 'pipes' | 'pump' | 'truck';
export type AdCtaType = 'call' | 'whatsapp' | 'web';
export type AdEventType = 'impression' | 'click';

export interface AdCta {
  type: AdCtaType;
  label: string;
  value: string;
}

export interface Ad {
  id: string;
  advertiserName: string;
  category: AdCategory;
  /** Zonas generales donde se muestra (nunca colonias). */
  zones: string[];
  /** Máx. 60 caracteres. */
  headline: string;
  /** Máx. 180 caracteres. */
  body: string;
  highlights: string[];
  art: AdArtKind;
  /** Color de marca del anunciante (ilustración y logo). */
  color: string;
  cta: AdCta[];
  placements: AdPlacement[];
  /** Anuncio fijo: en su espacio se muestra siempre primero y no rota con los demás. */
  featured?: boolean;
  /** AAAA-MM-DD */
  startDate: string;
  endDate: string;
  status: 'active' | 'paused';
}

/**
 * Lo único que puede usarse para elegir anuncios: espacio y zona general.
 * No existe ni debe añadirse aquí nada del usuario, su tanque, su consumo ni sus alertas.
 */
export interface AdSelection {
  placement: AdPlacement;
  zone: string;
}

export const AD_CATEGORY_LABEL: Record<AdCategory, string> = {
  plomeria: 'Plomería y suministros',
  tanques: 'Tanques y cisternas',
  filtracion: 'Filtración y purificación',
  bombas: 'Bombas y presión',
  pipas: 'Pipas y transporte de agua',
};
