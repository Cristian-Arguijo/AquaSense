import { ADS_ZONE } from '@/utils/config';
import type { Ad } from '@/types/ad';

/** Fecha AAAA-MM-DD a `offset` días de hoy: los anuncios de ejemplo siempre están vigentes (salvo los de prueba). */
const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Teléfonos ficticios e inválidos a propósito (0000-0000): ninguna llamada real.
const FAKE = '50400000000';
const both = ['dashboard_banner', 'pipas_card'] as const;
const zones = [ADS_ZONE];

// HidroFix: los contactos vienen de variables de entorno; si faltan, la acción se omite.
const hidrofixCta: Ad['cta'] = [];
const hfPhone = process.env.EXPO_PUBLIC_HIDROFIX_PHONE?.trim();
const hfWhatsapp = process.env.EXPO_PUBLIC_HIDROFIX_WHATSAPP?.trim();
if (hfPhone) hidrofixCta.push({ type: 'call', label: 'Llamar', value: hfPhone });
if (hfWhatsapp) hidrofixCta.push({ type: 'whatsapp', label: 'WhatsApp', value: hfWhatsapp });

export const SEED_ADS: Ad[] = [
  // Empresa promocionada fija al pedir una pipa (lista de proveedores). Teléfonos ficticios.
  {
    id: 'ad_hidroruta',
    advertiserName: 'HidroRuta',
    category: 'pipas',
    zones,
    headline: 'Pipas de agua con entrega programada',
    body: 'Camiones cisterna de 3,000 a 10,000 L para tu casa, negocio o escuela.',
    highlights: ['Pipas de 3,000 a 10,000 L', 'Entrega programada', 'Cobertura en Tegucigalpa y Comayagüela'],
    art: 'truck',
    color: '#075985',
    cta: [
      { type: 'whatsapp', label: 'WhatsApp', value: FAKE },
      { type: 'call', label: 'Llamar', value: `+${FAKE}` },
    ],
    placements: ['pipas_card'],
    featured: true,
    startDate: day(-30),
    endDate: day(90),
    status: 'active',
  },
  {
    id: 'ad_hidrofix',
    advertiserName: 'HidroFix Soluciones Hidráulicas',
    category: 'plomeria',
    zones,
    headline: 'Insumos y plomería certificada en Tegucigalpa',
    body: 'Tienda de insumos y taller técnico hidrosanitario con permiso municipal y facturación fiscal.',
    highlights: [
      'Más de 120 productos: tubería PVC, CPVC y PPR, válvulas, bombas y grifería',
      'Plomería general y mantenimiento residencial',
      'Diagnóstico acústico de microfugas sin demoler',
      'Prueba hidrostática a 80 PSI con garantía escrita de 90 días',
      'Aliado de AquaSense en el montaje hidráulico de tanques',
    ],
    art: 'pipes',
    color: '#0E7490',
    cta: hidrofixCta,
    placements: [...both],
    startDate: day(-30),
    endDate: day(60),
    status: 'active',
  },
  {
    id: 'ad_tanqueshn',
    advertiserName: 'TanquesHN (ejemplo)',
    category: 'tanques',
    zones,
    headline: 'Tanques de 1,100 a 5,000 L con instalación',
    body: 'Tanques plásticos tricapa con base, conexiones y entrega.',
    highlights: ['Tricapa, protección UV', 'Base y conexiones incluidas', 'Entrega e instalación'],
    art: 'tank',
    color: '#1D4ED8',
    cta: [
      { type: 'call', label: 'Llamar', value: `+${FAKE}` },
      { type: 'whatsapp', label: 'WhatsApp', value: FAKE },
    ],
    placements: [...both],
    startDate: day(-20),
    endDate: day(40),
    status: 'active',
  },
  {
    id: 'ad_cisternasvalle',
    advertiserName: 'Cisternas del Valle (ejemplo)',
    category: 'tanques',
    zones,
    headline: 'Cisternas de concreto y limpieza anual',
    body: 'Construcción, impermeabilizado y lavado de cisternas.',
    highlights: ['Cisternas desde 3,000 L', 'Impermeabilizado interior', 'Lavado y desinfección'],
    art: 'cistern',
    color: '#0F766E',
    cta: [{ type: 'whatsapp', label: 'WhatsApp', value: FAKE }],
    placements: [...both],
    startDate: day(-10),
    endDate: day(50),
    status: 'active',
  },
  {
    id: 'ad_agupura',
    advertiserName: 'AguaPura Filtros (ejemplo)',
    category: 'filtracion',
    zones,
    headline: 'Filtros y purificadores para tu hogar',
    body: 'Filtros de sedimentos, carbón activado y purificadores UV.',
    highlights: ['Filtros para tanque y grifo', 'Cambio de cartuchos a domicilio', 'Garantía de instalación'],
    art: 'filter',
    color: '#0369A1',
    cta: [
      { type: 'whatsapp', label: 'WhatsApp', value: FAKE },
      { type: 'web', label: 'Sitio web', value: 'https://example.org' },
    ],
    placements: [...both],
    startDate: day(-15),
    endDate: day(30),
    status: 'active',
  },
  {
    id: 'ad_presionplus',
    advertiserName: 'PresiónPlus Bombas (ejemplo)',
    category: 'bombas',
    zones,
    headline: 'Bombas y presurizadores para tu cisterna',
    body: 'Más presión de agua en cada piso, con instalación.',
    highlights: ['Bombas periféricas y centrífugas', 'Presurizadores automáticos', 'Servicio técnico'],
    art: 'pump',
    color: '#B45309',
    cta: [{ type: 'call', label: 'Llamar', value: `+${FAKE}` }],
    placements: [...both],
    startDate: day(-5),
    endDate: day(25),
    status: 'active',
  },
  // Anuncios de prueba: no deben mostrarse nunca.
  {
    id: 'ad_pausado',
    advertiserName: 'PurificaMax (ejemplo)',
    category: 'filtracion',
    zones,
    headline: 'Anuncio pausado (no se muestra)',
    body: 'Sirve para comprobar que un anuncio pausado no se entrega.',
    highlights: [],
    art: 'filter',
    color: '#7C3AED',
    cta: [],
    placements: [...both],
    startDate: day(-30),
    endDate: day(30),
    status: 'paused',
  },
  {
    id: 'ad_vencido',
    advertiserName: 'Tanques Express (ejemplo)',
    category: 'tanques',
    zones,
    headline: 'Anuncio vencido (no se muestra)',
    body: 'Sirve para comprobar que un anuncio vencido no se entrega.',
    highlights: [],
    art: 'tank',
    color: '#BE123C',
    cta: [],
    placements: [...both],
    startDate: day(-60),
    endDate: day(-5),
    status: 'active',
  },
];
