import { Platform } from 'react-native';

export const Palette = {
  light: {
    background: '#F6F7FB',
    surface: '#FFFFFF',
    surfaceSubtle: '#EEF1F6',
    border: '#E5E8F0',
    text: '#14171F',
    textSecondary: '#5D6679',
    textMuted: '#8A94A6',
    accent: '#4F6EF7',
    accentTint: '#EEF2FF',
    accentText: '#FFFFFF',
    success: '#15803D',
    successTint: '#ECFDF3',
    warning: '#B45309',
    warningTint: '#FEF7EC',
    danger: '#DC2626',
    dangerTint: '#FEF2F2',
  },
  dark: {
    background: '#0E1117',
    surface: '#161B22',
    surfaceSubtle: '#1E242E',
    border: '#2A313D',
    text: '#F0F3F8',
    textSecondary: '#9BA4B5',
    textMuted: '#6E7787',
    accent: '#6E89FF',
    accentTint: '#1D2540',
    accentText: '#FFFFFF',
    success: '#4ADE80',
    successTint: '#132A1E',
    warning: '#FBBF24',
    warningTint: '#2B2112',
    danger: '#F87171',
    dangerTint: '#2D1719',
  },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/**
 * Corner radius scale in density-independent pixels. `xs` and `2xl` mirror the
 * web SDK's `--tempest-radius-xs` / `--tempest-radius-2xl` steps; the values
 * follow the native scale, not the web's, so existing components keep their look.
 */
export const Radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 28,
  full: 9999,
} as const;

export const TypographyScale = {
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' as const },
  small: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const },
  smallBold: { fontSize: 14, lineHeight: 20, fontWeight: '600' as const },
  default: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  heading: { fontSize: 18, lineHeight: 26, fontWeight: '600' as const },
  subtitle: { fontSize: 24, lineHeight: 32, fontWeight: '600' as const },
  title: { fontSize: 32, lineHeight: 40, fontWeight: '700' as const },
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

/**
 * Elevation presets as React Native shadow props (iOS/web `shadow*`, Android
 * `elevation`). `xs`, `lg` and `xl` mirror the web SDK's `--tempest-shadow-*`
 * steps using the first layer of each web shadow, with the blur halved because
 * `shadowRadius` is a radius and CSS blur is a diameter. The inset
 * `--tempest-shadow-inner` has no native equivalent.
 */
export const Shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  xs: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 1,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 2,
  },
  lg: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 4,
  },
  xl: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.18,
    shadowRadius: 36,
    elevation: 8,
  },
} as const;
