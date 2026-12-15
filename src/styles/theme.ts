import './global.css';

import {
  applyCreateThemeOptions,
  hasCreateThemeOptions,
  resolveRadius,
  type CreateThemeOptions,
  type GeneratedTheme,
} from './generateTheme';
import {
  DEFAULT_CHART_COLORS,
  deriveTempestColors,
  TEMPEST_COLOR_ALIASES,
  type NativeThemeColors,
  type TempestColorTokens,
} from './tempestColors';
import { Fonts, Palette, Radius, Shadows, Spacing, TypographyScale } from './tokens';

/**
 * The resolved color scheme a theme is built for.
 *
 * Divergence: the web SDK's `ThemeMode` also includes `"system"`; here that
 * user-facing union is {@link ThemePreference}, and this type matches the web
 * `ResolvedTheme`.
 */
export type ThemeMode = 'light' | 'dark';

/**
 * The scheme actually applied, same as the web SDK's `ResolvedTheme`.
 */
export type ResolvedTheme = ThemeMode;

/**
 * The user preference: a fixed scheme or follow the device (`system`).
 */
export type ThemePreference = 'light' | 'dark' | 'system';

/**
 * Every color token of a theme: the native ones plus the web SDK
 * `--tempest-*` names (see `TempestColorTokens`).
 */
export type ThemeColors = NativeThemeColors & TempestColorTokens;

export type ThemeColor = keyof ThemeColors;

export type ThemeSpacing = {
  [K in keyof typeof Spacing]: number;
};

export type ThemeRadius = {
  [K in keyof typeof Radius]: number;
};

/**
 * Native per-token overrides, applied verbatim on top of the theme.
 *
 * Overriding a native color also updates its pure web aliases (`accent` →
 * `primary`, `background` → `bg`, …) unless the alias is overridden too. It
 * does not regenerate derived states such as `primaryHover`: pass the web
 * `primary` option for a full ramp.
 */
export type ThemeOverrides = {
  colors?: Partial<ThemeColors>;
  spacing?: Partial<ThemeSpacing>;
  radius?: Partial<ThemeRadius>;
};

/**
 * A complete theme for one scheme, as read by `useTheme` and `useStyles`.
 *
 * `chart` is the categorical series cycle (the web `--tempest-chart-1..N` plus
 * `--tempest-chart-count`); `colors.chart1..chart8` expose the same colors as
 * individual tokens.
 */
export interface AppTheme {
  mode: ThemeMode;
  colors: ThemeColors;
  spacing: ThemeSpacing;
  radius: ThemeRadius;
  typography: typeof TypographyScale;
  fonts: typeof Fonts;
  shadows: typeof Shadows;
  chart: readonly string[];
}

function buildColors(mode: ThemeMode): ThemeColors {
  return { ...Palette[mode], ...deriveTempestColors(Palette[mode], mode) };
}

export const lightTheme: AppTheme = {
  mode: 'light',
  colors: buildColors('light'),
  spacing: Spacing,
  radius: Radius,
  typography: TypographyScale,
  fonts: Fonts,
  shadows: Shadows,
  chart: DEFAULT_CHART_COLORS.light,
};

export const darkTheme: AppTheme = {
  mode: 'dark',
  colors: buildColors('dark'),
  spacing: Spacing,
  radius: Radius,
  typography: TypographyScale,
  fonts: Fonts,
  shadows: Shadows,
  chart: DEFAULT_CHART_COLORS.dark,
};

export const themes: Record<ThemeMode, AppTheme> = {
  light: lightTheme,
  dark: darkTheme,
};

function mergeDefined<T extends object>(base: T, overrides?: Partial<T>): T {
  if (!overrides) {
    return base;
  }

  const merged = { ...base };
  for (const key of Object.keys(overrides) as (keyof T)[]) {
    const value = overrides[key];
    if (value !== undefined) {
      merged[key] = value as T[keyof T];
    }
  }
  return merged;
}

function mergeColors(base: ThemeColors, overrides?: Partial<ThemeColors>): ThemeColors {
  const merged = mergeDefined(base, overrides);
  if (!overrides || merged === base) {
    return merged;
  }
  for (const [alias, native] of TEMPEST_COLOR_ALIASES) {
    if (overrides[native] !== undefined && overrides[alias] === undefined) {
      merged[alias] = merged[native];
    }
  }
  return merged;
}

/**
 * Builds a theme for one scheme, with optional overrides in either shape.
 *
 * `overrides` takes the native shape ({@link ThemeOverrides}), the web SDK
 * shape (`CreateThemeOptions`: `primary`, `gray`, statuses, `chart`, `radius`
 * preset, `focusRingAlpha`) or both at once; web options are derived first
 * and native token overrides win over them. Without overrides the shared base
 * theme object is returned.
 *
 * @example
 * ```ts
 * createTheme('dark', { primary: '#7c3aed', radius: 'lg' });
 * createTheme('light', { colors: { accent: '#112233' } });
 * ```
 */
export function createTheme(
  mode: ThemeMode,
  overrides?: ThemeOverrides | CreateThemeOptions
): AppTheme;
/**
 * Web SDK call shape: generates both schemes from a brand description.
 *
 * Divergence: returns one `AppTheme` per scheme instead of CSS token maps
 * (see `GeneratedTheme`). Pass the result to `TempestProvider` through
 * `themeOverrides={{ light: options, dark: options }}`, or read
 * `generated[mode]` directly.
 *
 * @example
 * ```ts
 * const { light, dark } = createTheme({ primary: '#7c3aed', chart: ['#7c3aed', '#0ea5e9'] });
 * ```
 */
export function createTheme(options?: CreateThemeOptions): GeneratedTheme;
export function createTheme(
  modeOrOptions?: ThemeMode | CreateThemeOptions,
  overrides?: ThemeOverrides | CreateThemeOptions
): AppTheme | GeneratedTheme {
  if (typeof modeOrOptions !== 'string') {
    return {
      light: createTheme('light', modeOrOptions),
      dark: createTheme('dark', modeOrOptions),
    };
  }

  const base = themes[modeOrOptions];
  if (!overrides) {
    return base;
  }

  const native = overrides as ThemeOverrides;
  const generated = hasCreateThemeOptions(overrides)
    ? applyCreateThemeOptions(base, overrides as CreateThemeOptions)
    : base;
  const radius =
    typeof native.radius === 'object'
      ? resolveRadius(generated.radius, native.radius)
      : generated.radius;

  return {
    ...generated,
    colors: mergeColors(generated.colors, native.colors),
    spacing: mergeDefined(generated.spacing, native.spacing),
    radius,
  };
}
