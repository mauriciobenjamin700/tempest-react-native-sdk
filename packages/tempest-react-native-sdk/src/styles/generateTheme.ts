import { contrastRatio, createColorScale, readableForeground, type ColorScale } from './color';
import {
  ON_SOLID_INK,
  THEME_STATUSES,
  writeChartTokens,
  writePrimaryTokens,
  writeStatusTokens,
} from './tempestColors';
import type { AppTheme, ThemeColors, ThemeRadius } from './theme';

/**
 * Radius presets accepted by `createTheme({ radius })`.
 *
 * Mirrors the web SDK's `ThemeRadius` union. Renamed because the native
 * `ThemeRadius` already names the radius token object.
 */
export type ThemeRadiusPreset = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';

/**
 * Radius steps a theme can set individually, as named by the web SDK.
 */
export type ThemeRadiusStep = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

/**
 * Web SDK theme input: a few brand colors expanded into the whole token set
 * for both schemes, derived in OKLCH and checked for contrast.
 *
 * Same fields as tempest-react-sdk's `CreateThemeOptions`, except the CSS-only
 * ones (`selector`, `darkSelector`, `inverse`, `inverseSelector`), which have
 * no meaning without a stylesheet. Radius values accept numbers (dp) as well
 * as the web strings (`"8px"`, `"0.5rem"` at 16 px per rem).
 */
export interface CreateThemeOptions {
  primary?: string;
  gray?: string;
  success?: string;
  warning?: string;
  danger?: string;
  info?: string;
  chart?: string[];
  radius?: ThemeRadiusPreset | Partial<Record<ThemeRadiusStep, string | number>>;
  focusRingAlpha?: number;
}

/**
 * A generated theme: one full native theme per scheme.
 *
 * Divergence: the web SDK returns `--tempest-*` token maps plus the CSS text
 * that carries them; React Native has no CSS custom properties, so each scheme
 * is the `AppTheme` object components read through `useTheme`.
 */
export interface GeneratedTheme {
  light: AppTheme;
  dark: AppTheme;
}

/**
 * Radius steps (dp) per preset.
 *
 * Ported from tempest-react-sdk's `RADIUS_PRESETS`, with `px` strings turned
 * into numbers.
 */
export const RADIUS_PRESETS: Readonly<
  Record<ThemeRadiusPreset, Readonly<Record<ThemeRadiusStep, number>>>
> = {
  none: { xs: 0, sm: 0, md: 0, lg: 0, xl: 0, '2xl': 0 },
  sm: { xs: 1, sm: 2, md: 4, lg: 6, xl: 8, '2xl': 12 },
  md: { xs: 2, sm: 4, md: 8, lg: 12, xl: 16, '2xl': 24 },
  lg: { xs: 4, sm: 6, md: 12, lg: 16, xl: 22, '2xl': 32 },
  xl: { xs: 6, sm: 10, md: 16, lg: 24, xl: 32, '2xl': 44 },
  full: { xs: 4, sm: 8, md: 9999, lg: 9999, xl: 9999, '2xl': 9999 },
};

/**
 * Pixels per `rem` when a web radius string uses `rem`.
 */
export const REM_IN_DP = 16;

function toDp(value: string | number): number {
  if (typeof value === 'number') {
    return value;
  }
  const parsed = parseFloat(value);
  return value.trim().endsWith('rem') ? parsed * REM_IN_DP : parsed;
}

/**
 * Merges a radius input (preset name, web step strings or native numbers)
 * over a radius token set. `undefined` and unparsable values are skipped.
 */
export function resolveRadius(
  base: ThemeRadius,
  radius: CreateThemeOptions['radius'] | Partial<ThemeRadius> | undefined
): ThemeRadius {
  if (radius === undefined) {
    return base;
  }
  const steps: Partial<Record<keyof ThemeRadius, string | number>> =
    typeof radius === 'string' ? RADIUS_PRESETS[radius] : radius;
  const merged = { ...base };
  for (const key of Object.keys(steps) as (keyof ThemeRadius)[]) {
    const value = steps[key];
    if (value === undefined) {
      continue;
    }
    const dp = toDp(value);
    if (!Number.isNaN(dp)) {
      merged[key] = dp;
    }
  }
  return merged;
}

function writeNeutralTokens(
  target: Record<string, string>,
  scale: ColorScale,
  mode: 'light' | 'dark'
): void {
  const light = mode === 'light';
  target.background = light ? '#ffffff' : scale[50];
  target.surface = light ? scale[50] : scale[100];
  target.surfaceSubtle = light ? scale[100] : scale[200];
  target.surface3 = light ? scale[200] : scale[300];
  target.border = light ? scale[200] : scale[300];
  target.borderStrong = light ? scale[300] : scale[400];
  target.text = scale[900];
  target.textSecondary = light ? scale[600] : scale[700];
  target.textMuted = light ? scale[500] : scale[600];
  target.bg = target.background;
  target.surface2 = target.surfaceSubtle;
  target.textSubtle = target.textMuted;
  target.chartGrid = target.border;
  target.chartAxis = target.textSubtle;
  target.neutralSolid = scale[700];
  target.neutralOnSolid = readableForeground(scale[700], '#ffffff', ON_SOLID_INK);
}

function warnOnTranslucentFocusRing(focusRingAlpha: number | undefined): void {
  if (focusRingAlpha === undefined || focusRingAlpha >= 1) {
    return;
  }
  if (typeof __DEV__ === 'undefined' || !__DEV__) {
    return;
  }
  console.warn(
    `[tempest-native-sdk] createTheme({ focusRingAlpha: ${focusRingAlpha} }) makes the focus ` +
      'ring translucent, so its contrast becomes whatever it composites over. Drop the option ' +
      'to get the opaque ring measured against the theme surfaces (WCAG 2.2 SC 1.4.11).'
  );
}

/**
 * Tells whether an override object carries any web SDK option.
 */
export function hasCreateThemeOptions(options: object): boolean {
  const record = options as CreateThemeOptions;
  return (
    typeof record.radius === 'string' ||
    record.primary !== undefined ||
    record.gray !== undefined ||
    record.chart !== undefined ||
    record.focusRingAlpha !== undefined ||
    THEME_STATUSES.some((status) => record[status] !== undefined)
  );
}

/**
 * Applies web SDK options to one scheme of a native theme, following the web
 * `createTheme` derivation: neutral ramp first (it repaints the surfaces),
 * then the primary family measured against those surfaces, then statuses,
 * chart series and radius. Only the families passed are regenerated.
 *
 * @param theme - The theme of the target scheme.
 * @param options - Web SDK theme options.
 */
export function applyCreateThemeOptions(theme: AppTheme, options: CreateThemeOptions): AppTheme {
  const { mode } = theme;
  const { primary, gray, chart, radius, focusRingAlpha } = options;
  warnOnTranslucentFocusRing(focusRingAlpha);
  const colors: Record<string, string> = { ...theme.colors };

  if (gray) {
    writeNeutralTokens(colors, createColorScale(gray, mode, { anchor: false, neutral: true }), mode);
  }
  if (primary || gray || focusRingAlpha !== undefined) {
    const surfaces = [colors.background, colors.surface, colors.surfaceSubtle, colors.surface3];
    writePrimaryTokens(colors, createColorScale(primary ?? colors.accent, mode), mode, surfaces, {
      withBase: Boolean(primary),
      focusRingAlpha,
    });
  }
  for (const status of THEME_STATUSES) {
    const value = options[status];
    if (value) {
      writeStatusTokens(colors, status, createColorScale(value, mode), mode, true);
    }
  }
  if (chart?.length) {
    writeChartTokens(colors, chart);
  }

  return {
    ...theme,
    colors: colors as ThemeColors,
    radius: resolveRadius(theme.radius, radius),
    chart: chart?.length ? [...chart] : theme.chart,
  };
}

/**
 * Contrast ratio of the generated primary foreground over the brand color, so
 * an app (or a test) can assert its brand clears WCAG AA (4.5) or AA-large (3).
 *
 * Same contract as tempest-react-sdk's `themeContrast`.
 *
 * @returns The ratio, or `null` when no `primary` was provided.
 */
export function themeContrast(options: CreateThemeOptions): number | null {
  if (!options.primary) {
    return null;
  }
  const scale = createColorScale(options.primary, 'light');
  return contrastRatio(scale[500], readableForeground(scale[500]));
}
