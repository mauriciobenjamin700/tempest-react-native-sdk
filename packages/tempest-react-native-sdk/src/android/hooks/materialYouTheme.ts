import type { MaterialColors } from '@expo/ui/jetpack-compose';

import type { ThemeColors, ThemeOverrides } from '../../styles/theme';

/**
 * Material 3 role that feeds each Tempest color token. Derived tokens
 * (`primaryHover`, `dangerFg`, `surface3`, etc.) are mapped explicitly because
 * `createTheme` only syncs direct aliases; hover/pressed states reuse `primary`
 * or `error` since Material 3 has no separate role for them. `success`,
 * `warning` and their tints have no Material 3 role, so they keep the Tempest
 * palette.
 */
const MATERIAL_ROLE_BY_TOKEN: Partial<Record<keyof ThemeColors, keyof MaterialColors>> = {
  background: 'background',
  surface: 'surfaceContainerLow',
  surfaceSubtle: 'surfaceContainerHigh',
  surface3: 'surfaceContainerHighest',
  border: 'outlineVariant',
  borderStrong: 'outline',
  text: 'onSurface',
  textSecondary: 'onSurfaceVariant',
  textMuted: 'outline',
  accent: 'primary',
  accentTint: 'primaryContainer',
  accentText: 'onPrimary',
  primary: 'primary',
  primaryHover: 'primary',
  primaryActive: 'primary',
  primarySoft: 'primaryContainer',
  primarySoftHover: 'primaryContainer',
  primaryOnSoft: 'onPrimaryContainer',
  primarySolid: 'primary',
  primaryOnSolid: 'onPrimary',
  focusRingColor: 'primary',
  selectedIndicator: 'primary',
  danger: 'error',
  dangerTint: 'errorContainer',
  dangerFg: 'onErrorContainer',
  dangerBorder: 'error',
  dangerSolid: 'error',
  dangerOnSolid: 'onError',
  dangerHover: 'error',
};

/**
 * Maps a Material 3 palette (e.g. the Material You colors of the device) to
 * Tempest theme overrides, ready for `createTheme(mode, overrides)` or the
 * `themeOverrides` prop of `TempestProvider`.
 *
 * Pure and platform-independent: it only reshapes the palette. `success`,
 * `successTint`, `warning` and `warningTint` are left out because Material 3
 * has no matching role, so they keep the Tempest values.
 *
 * @param colors - Palette from `useMaterialYouColors` or `getMaterialColors`.
 * @returns Overrides holding only the mapped color tokens.
 *
 * @example
 * const theme = createTheme('dark', materialColorsToThemeOverrides(colors));
 */
export function materialColorsToThemeOverrides(colors: MaterialColors): ThemeOverrides {
  const entries = Object.entries(MATERIAL_ROLE_BY_TOKEN).flatMap(([token, role]) =>
    role ? [[token, colors[role]] as const] : []
  );
  return { colors: Object.fromEntries(entries) as Partial<ThemeColors> };
}
