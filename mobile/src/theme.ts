import type { AccentTheme, BackgroundTheme } from './types/aquasense';

/** AquaSense Design System 2.0 — Ocean Navy · Ocean Blue · Aqua Cyan · Water Mist */
export const brand = {
  oceanNavy: '#0B2039',
  oceanBlue: '#006DAD',
  aquaCyan: '#00B8D9',
  waterMist: '#EAF5FA',
  cloudWhite: '#F8FAFC',
  slate: '#64748B',
} as const;

export const semantic = {
  success: '#16A34A',
  warning: '#D97706',
  danger: '#DC2626',
  info: '#006DAD',
  amber: '#F59E0B',
} as const;

export const radii = { sm: 8, md: 12, lg: 16, xl: 20, hero: 22, full: 9999 } as const;
export const spacing = { xs: 4, sm: 8, md: 12, base: 16, lg: 20, xl: 24, xxl: 32 } as const;

export interface Palette {
  isDark: boolean;
  canvas: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  waterTop: string;
  waterMid: string;
  waterDeep: string;
  tabBar: string;
  backdrop: string;
  /** colores del fondo atmosférico (degradado vertical) */
  bgGradient: [string, string, string];
  bgGlow: string;
}

const light = {
  isDark: false,
  canvas: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#EAF5FA',
  border: '#E2E8F0',
  textPrimary: '#0B2039',
  textSecondary: '#475569',
  textMuted: '#64748B',
  accent: '#006DAD',
  accentSoft: '#EAF5FA',
  waterTop: '#00B8D9',
  waterMid: '#006DAD',
  waterDeep: '#0B2039',
  tabBar: 'rgba(255,255,255,0.96)',
  backdrop: 'rgba(11,32,57,0.45)',
  bgGradient: ['#EAF5FA', '#F5FAFD', '#F8FAFC'],
  bgGlow: 'rgba(0,184,217,0.12)',
} satisfies Palette;

const dark = {
  isDark: true,
  canvas: '#071321',
  surface: '#0D1D31',
  surfaceElevated: '#12253E',
  surfaceMuted: '#132842',
  border: '#1C324E',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  accent: '#00B8D9',
  accentSoft: 'rgba(0,184,217,0.14)',
  waterTop: '#00B8D9',
  waterMid: '#006DAD',
  waterDeep: '#0B2039',
  tabBar: 'rgba(7,19,33,0.96)',
  backdrop: 'rgba(0,0,0,0.6)',
  bgGradient: ['#0B2039', '#081728', '#06101C'],
  bgGlow: 'rgba(0,184,217,0.14)',
} satisfies Palette;

const accents: Record<
  AccentTheme,
  { light: Partial<Palette>; dark: Partial<Palette> }
> = {
  azul: { light: {}, dark: {} },
  turquesa: {
    light: {
      accent: '#0D9488',
      accentSoft: 'rgba(13,148,136,0.12)',
      waterTop: '#2DD4BF',
      waterMid: '#0D9488',
      waterDeep: '#115E59',
    },
    dark: {
      accent: '#2DD4BF',
      accentSoft: 'rgba(45,212,191,0.14)',
      waterTop: '#2DD4BF',
      waterMid: '#0D9488',
      waterDeep: '#115E59',
    },
  },
  indigo: {
    light: {
      accent: '#1D4ED8',
      accentSoft: 'rgba(29,78,216,0.12)',
      waterTop: '#60A5FA',
      waterMid: '#1D4ED8',
      waterDeep: '#1E3A8A',
    },
    dark: {
      accent: '#60A5FA',
      accentSoft: 'rgba(96,165,250,0.14)',
      waterTop: '#60A5FA',
      waterMid: '#1D4ED8',
      waterDeep: '#1E3A8A',
    },
  },
};

const backgrounds: Record<
  BackgroundTheme,
  { light: Pick<Palette, 'bgGradient' | 'bgGlow'>; dark: Pick<Palette, 'bgGradient' | 'bgGlow'> }
> = {
  minimal: {
    light: { bgGradient: ['#F8FAFC', '#F8FAFC', '#F8FAFC'], bgGlow: 'rgba(0,0,0,0)' },
    dark: { bgGradient: ['#071321', '#071321', '#071321'], bgGlow: 'rgba(0,0,0,0)' },
  },
  aqua: {
    light: { bgGradient: ['#EAF5FA', '#F5FAFD', '#F8FAFC'], bgGlow: 'rgba(0,184,217,0.12)' },
    dark: { bgGradient: ['#0B2039', '#081728', '#06101C'], bgGlow: 'rgba(0,184,217,0.14)' },
  },
  atardecer: {
    light: { bgGradient: ['#E6F1FA', '#F1ECE4', '#F8FAFC'], bgGlow: 'rgba(245,158,11,0.12)' },
    dark: { bgGradient: ['#0B2039', '#141929', '#09111C'], bgGlow: 'rgba(217,119,6,0.12)' },
  },
  oceano: {
    light: { bgGradient: ['#DFF0F6', '#EDF6FA', '#F8FAFC'], bgGlow: 'rgba(0,109,173,0.14)' },
    dark: { bgGradient: ['#082035', '#071828', '#050F1A'], bgGlow: 'rgba(0,109,173,0.2)' },
  },
};

export function buildPalette(
  isDark: boolean,
  accent: AccentTheme,
  background: BackgroundTheme
): Palette {
  const base = isDark ? dark : light;
  const key = isDark ? 'dark' : 'light';
  return {
    ...base,
    ...accents[accent][key],
    ...backgrounds[background][key],
  };
}

export const cardShadow = {
  shadowColor: '#0B2039',
  shadowOpacity: 0.06,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
} as const;
