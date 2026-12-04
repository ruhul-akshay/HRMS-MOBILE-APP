export type ThemeMode = 'light' | 'dark';

export type ThemeColorKey = 'indigo' | 'blue' | 'emerald' | 'purple' | 'amber' | 'rose';

export interface ThemePalette {
  id: ThemeColorKey;
  name: string;
  preview: string;
  primary: string;
  primaryDark: string;
  primaryLight: string;
  primaryBg: string;
  gradient: readonly [string, string, string];
}

export const THEME_PALETTES: Record<ThemeColorKey, ThemePalette> = {
  indigo: {
    id: 'indigo',
    name: 'Royal Indigo',
    preview: '#4F46E5',
    primary: '#4F46E5',
    primaryDark: '#3730A3',
    primaryLight: '#EEF2FF',
    primaryBg: '#F5F7FF',
    gradient: ['#312E81', '#4F46E5', '#6366F1'],
  },
  blue: {
    id: 'blue',
    name: 'Ocean Blue',
    preview: '#2563EB',
    primary: '#2563EB',
    primaryDark: '#1D4ED8',
    primaryLight: '#DBEAFE',
    primaryBg: '#EFF6FF',
    gradient: ['#1E40AF', '#2563EB', '#3B82F6'],
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Mint',
    preview: '#059669',
    primary: '#059669',
    primaryDark: '#047857',
    primaryLight: '#D1FAE5',
    primaryBg: '#ECFDF5',
    gradient: ['#065F46', '#059669', '#10B981'],
  },
  purple: {
    id: 'purple',
    name: 'Electric Violet',
    preview: '#7C3AED',
    primary: '#7C3AED',
    primaryDark: '#6D28D9',
    primaryLight: '#EDE9FE',
    primaryBg: '#F5F3FF',
    gradient: ['#5B21B6', '#7C3AED', '#8B5CF6'],
  },
  amber: {
    id: 'amber',
    name: 'Sunset Amber',
    preview: '#D97706',
    primary: '#D97706',
    primaryDark: '#B45309',
    primaryLight: '#FEF3C7',
    primaryBg: '#FFFBEB',
    gradient: ['#92400E', '#D97706', '#F59E0B'],
  },
  rose: {
    id: 'rose',
    name: 'Crimson Rose',
    preview: '#E11D48',
    primary: '#E11D48',
    primaryDark: '#BE123C',
    primaryLight: '#FFE4E6',
    primaryBg: '#FFF1F2',
    gradient: ['#9F1239', '#E11D48', '#F43F5E'],
  },
};

export const BASE_COLORS = {
  // Static status accents
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  error: '#DC2626',
  errorLight: '#FEE2E2',
  info: '#0EA5E9',
  infoLight: '#E0F2FE',

  // Static color tokens
  purple: '#8B5CF6',
  purpleLight: '#F5F3FF',
  purpleDark: '#4C1D95',
  pink: '#DB2777',
  pinkLight: '#FCE7F3',
  indigo: '#4F46E5',
  indigoLight: '#EEF2FF',
  amber: '#F59E0B',
  amberLight: '#FEF3C7',
  emerald: '#10B981',
  emeraldLight: '#D1FAE5',
  sky: '#0284C7',
  skyLight: '#E0F2FE',
  orange: '#EA580C',
  orangeLight: '#FFEDD5',
  rose: '#DC2626',
  roseLight: '#FEE2E2',

  // Slate scales
  slate50: '#F8FAFC',
  slate100: '#F1F5F9',
  slate200: '#E2E8F0',
  slate300: '#CBD5E1',
  slate400: '#94A3B8',
  slate500: '#64748B',
  slate600: '#475569',
  slate900: '#0F172A',
};

/**
 * Builds the full theme colors mapping based on mode (Day/Night) and primary accent
 */
export function getThemeColors(mode: ThemeMode = 'light', colorKey: ThemeColorKey = 'indigo') {
  const palette = THEME_PALETTES[colorKey] || THEME_PALETTES.indigo;
  const isDark = mode === 'dark';

  return {
    ...BASE_COLORS,

    // Primary Accents
    primary: palette.primary,
    primaryDark: palette.primaryDark,
    primaryLight: isDark ? 'rgba(99, 102, 241, 0.22)' : palette.primaryLight,
    primaryBg: isDark ? '#1E1B4B' : palette.primaryBg,
    gradient: palette.gradient,

    // Background & Surfaces
    background: isDark ? '#0B0F19' : '#F8FAFC',
    bg: isDark ? '#0B0F19' : '#F8FAFC',
    surface: isDark ? '#1E293B' : '#FFFFFF',
    cardBg: isDark ? '#1E293B' : '#FFFFFF',
    card: isDark ? '#1E293B' : '#FFFFFF',
    drawerBg: isDark ? '#0F172A' : '#F8FAFC',
    drawerCard: isDark ? '#1E293B' : '#FFFFFF',

    // Typography
    textPrimary: isDark ? '#F8FAFC' : '#0F172A',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    textTertiary: isDark ? '#64748B' : '#94A3B8',
    textInverse: isDark ? '#0F172A' : '#FFFFFF',
    text: isDark ? '#F8FAFC' : '#0F172A',
    textMuted: isDark ? '#64748B' : '#94A3B8',
    secondary: isDark ? '#94A3B8' : '#0F172A',

    // Borders & Dividers
    border: isDark ? '#334155' : '#E2E8F0',
    borderDark: isDark ? '#475569' : '#CBD5E1',
    borderLight: isDark ? '#1E293B' : '#F1F5F9',

    // Overlays & Translucency
    overlay: isDark ? 'rgba(0, 0, 0, 0.75)' : 'rgba(15, 23, 42, 0.45)',
  };
}

// Global mutable COLORS object. Initialized to Day mode + Indigo accent.
export const COLORS = {
  ...getThemeColors('light', 'indigo'),
};

/**
 * Updates the global COLORS object in-place so all consumers automatically receive the updated values.
 */
export function updateGlobalColors(mode: ThemeMode, colorKey: ThemeColorKey) {
  const updated = getThemeColors(mode, colorKey);
  Object.assign(COLORS, updated);
}

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  xxxxl: 40,
} as const;

export const BORDER_RADIUS = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
} as const;

export const SHADOWS = {
  sm: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  md: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  lg: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 5 },
} as const;

export const TYPOGRAPHY = {
  h1: { fontSize: 28, lineHeight: 36, fontWeight: '700' as const },
  h2: { fontSize: 24, lineHeight: 32, fontWeight: '700' as const },
  h3: { fontSize: 20, lineHeight: 28, fontWeight: '600' as const },
  h4: { fontSize: 18, lineHeight: 24, fontWeight: '600' as const },
  bodyLarge: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  body: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const },
  bodySmall: { fontSize: 12, lineHeight: 16, fontWeight: '400' as const },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500' as const },
  labelSmall: { fontSize: 12, lineHeight: 16, fontWeight: '500' as const },
  caption: { fontSize: 11, lineHeight: 14, fontWeight: '400' as const },
} as const;

export default {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  TYPOGRAPHY,
};
