import { APP_CONFIG } from '@/constants/app';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  overlay: string;
  shadow: string;
}

export const lightColors: ThemeColors = {
  background: '#F6F7F9',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF0F4',
  border: '#E2E5EB',
  text: '#11141A',
  textMuted: '#5B6271',
  textSubtle: '#8A91A0',
  primary: APP_CONFIG.accent.light,
  primarySoft: APP_CONFIG.accent.lightSoft,
  onPrimary: '#FFFFFF',
  success: '#16A34A',
  successSoft: '#DCFCE7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  overlay: 'rgba(8, 10, 14, 0.45)',
  shadow: '#0B0F19',
};

export const darkColors: ThemeColors = {
  background: '#0C0E12',
  surface: '#16191F',
  surfaceAlt: '#1F232B',
  border: '#2A2F39',
  text: '#F2F4F7',
  textMuted: '#A3AAB8',
  textSubtle: '#6F7787',
  primary: APP_CONFIG.accent.dark,
  primarySoft: APP_CONFIG.accent.darkSoft,
  onPrimary: '#0C0E12',
  success: '#4ADE80',
  successSoft: '#12301E',
  danger: '#F87171',
  dangerSoft: '#3A1717',
  warning: '#FBBF24',
  warningSoft: '#3A2A0B',
  overlay: 'rgba(0, 0, 0, 0.6)',
  shadow: '#000000',
};

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;

export const typography = {
  display: { fontSize: 32, lineHeight: 38, fontWeight: '700' as const, letterSpacing: -0.5 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700' as const, letterSpacing: -0.3 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '600' as const },
  subheading: { fontSize: 16, lineHeight: 22, fontWeight: '600' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' as const },
  mono: { fontSize: 13, lineHeight: 19, fontWeight: '400' as const },
} as const;

export type TypographyVariant = keyof typeof typography;

/** Minimum touch target recommended by platform guidelines. */
export const TOUCH_TARGET = 44;

/** Neutral, accessible palette used for user-selectable colors (categories, habits…). */
export const SWATCHES = [
  '#EF4444', '#F97316', '#F59E0B', '#EAB308', '#84CC16', '#22C55E',
  '#10B981', '#14B8A6', '#06B6D4', '#0EA5E9', '#3B82F6', '#6366F1',
  '#8B5CF6', '#A855F7', '#D946EF', '#EC4899', '#F43F5E', '#64748B',
] as const;
