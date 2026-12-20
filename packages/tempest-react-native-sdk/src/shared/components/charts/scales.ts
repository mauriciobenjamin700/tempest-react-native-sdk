import type { AppTheme, ThemeMode } from '../../../styles/theme';

/** How many steps the sequential token scale has. */
export const SEQUENTIAL_STEP_COUNT = 7;

/** How many steps the diverging token scale has, midpoint included. */
export const DIVERGING_STEP_COUNT = 9;

/**
 * First sequential step that clears 2:1 against the chart surface.
 *
 * A sequential scale may let its near-zero end recede into the surface; an
 * ordinal scale needs every step to remain clearly visible.
 */
export const ORDINAL_START_STEP = 3;

/** A resolved color string returned by the chart scale helpers. */
export type ChartColorToken = string;

/**
 * Sequential chart ramp ported from `tempest-react-sdk`'s `colors.css`
 * (`--tempest-chart-sequential-1..7`).
 */
export const SEQUENTIAL_SCALE_PALETTES: Record<ThemeMode, readonly string[]> = {
  light: [
    '#dde8fe',
    '#acc8fe',
    '#7aa7ff',
    '#4983fc',
    '#3667ce',
    '#2b4e96',
    '#25375a',
  ],
  dark: [
    '#172849',
    '#1b3c83',
    '#2453b9',
    '#376fe5',
    '#5b90fb',
    '#8cb2fa',
    '#bad2fe',
  ],
};

/**
 * Diverging chart ramp ported from `tempest-react-sdk`'s `colors.css`
 * (`--tempest-chart-diverging-1..9`).
 */
export const DIVERGING_SCALE_PALETTES: Record<ThemeMode, readonly string[]> = {
  light: [
    '#0f3ca1',
    '#416eca',
    '#7ba0e7',
    '#bdd2f9',
    '#e4e7ec',
    '#f6c3bc',
    '#de847a',
    '#ba473f',
    '#870f11',
  ],
  dark: [
    '#1543a8',
    '#416eca',
    '#7599e0',
    '#b0c5ec',
    '#262d3f',
    '#e8b6af',
    '#d77e74',
    '#ba473f',
    '#94020c',
  ],
};

/** Options for {@link sequentialScale}. */
export interface SequentialScaleOptions {
  /** Lowest value in the data. */
  min: number;
  /** Highest value in the data. */
  max: number;
  /**
   * Keep every step visible against the surface, for discrete ordered marks.
   *
   * Off by default: a heatmap wants its near-zero cells to recede. Turn it on
   * for tiers, funnel stages or anything where each step is its own mark.
   */
  ordinal?: boolean;
  /** Theme or color mode used to resolve palette colors. Defaults to `light`. */
  theme?: Pick<AppTheme, 'mode'> | ThemeMode;
}

/** Options for {@link divergingScale}. */
export interface DivergingScaleOptions {
  /** Lowest value in the data. */
  min: number;
  /** Highest value in the data. */
  max: number;
  /**
   * The value that means "no deviation". Default `0`.
   */
  center?: number;
  /** Theme or color mode used to resolve palette colors. Defaults to `light`. */
  theme?: Pick<AppTheme, 'mode'> | ThemeMode;
}

/** Resolves a theme or mode argument to a {@link ThemeMode}. */
function resolveMode(theme?: Pick<AppTheme, 'mode'> | ThemeMode): ThemeMode {
  if (!theme) return 'light';
  return typeof theme === 'string' ? theme : theme.mode;
}

/**
 * Clamp `value` into `0...1` against a domain, tolerating a reversed or empty one.
 */
function normalize(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  if (hi === lo) return 0.5;
  return Math.min(1, Math.max(0, (value - lo) / (hi - lo)));
}

/** Map a `0...1` position onto `1...steps`, inclusive. */
function stepOf(t: number, steps: number): number {
  return Math.min(steps, Math.max(1, Math.round(t * (steps - 1)) + 1));
}

/**
 * Build a magnitude scale over the theme's sequential chart ramp.
 *
 * Platform divergence: the web SDK returns `var(--tempest-chart-sequential-N)`;
 * React Native has no CSS variables, so this returns resolved hex colors from
 * the given `theme` (or `light` by default).
 *
 * @param options The data domain, ordinal visibility flag and optional theme.
 * @returns A function from value to a resolved hex color string.
 */
export function sequentialScale(
  options: SequentialScaleOptions,
): (value: number) => ChartColorToken {
  const { min, max, ordinal = false, theme } = options;
  const palette = SEQUENTIAL_SCALE_PALETTES[resolveMode(theme)];
  const first = ordinal ? ORDINAL_START_STEP : 1;
  const span = SEQUENTIAL_STEP_COUNT - first + 1;
  return (value) => {
    const step = first + stepOf(normalize(value, min, max), span) - 1;
    return palette[step - 1] ?? palette[0];
  };
}

/**
 * Build a polarity scale over the theme's diverging chart ramp.
 *
 * Each arm is scaled against its own distance from `center`, so an asymmetric
 * domain still uses the full cool arm for its negative values.
 *
 * Platform divergence: returns resolved hex colors from the given `theme` (or
 * `light` by default) instead of CSS variable references.
 *
 * @param options The data domain, neutral centre and optional theme.
 * @returns A function from value to a resolved hex color string.
 */
export function divergingScale(
  options: DivergingScaleOptions,
): (value: number) => ChartColorToken {
  const { min, max, center = 0, theme } = options;
  const palette = DIVERGING_SCALE_PALETTES[resolveMode(theme)];
  const mid = Math.ceil(DIVERGING_STEP_COUNT / 2);
  const armSteps = mid - 1;
  const coolSpan = Math.abs(center - Math.min(min, max));
  const warmSpan = Math.abs(Math.max(min, max) - center);

  return (value) => {
    if (!Number.isFinite(value) || value === center) {
      return palette[mid - 1];
    }
    if (value < center) {
      if (coolSpan === 0) return palette[mid - 1];
      const t = Math.min(1, (center - value) / coolSpan);
      return palette[mid - stepOf(t, armSteps) - 1];
    }
    if (warmSpan === 0) return palette[mid - 1];
    const t = Math.min(1, (value - center) / warmSpan);
    return palette[mid + stepOf(t, armSteps) - 1];
  };
}

/**
 * Every step of a chart scale, in order — for rendering a legend.
 *
 * @param kind Which scale (`sequential` or `diverging`).
 * @param theme Optional theme or mode. Defaults to `light`.
 * @returns The resolved color strings, lightest/coolest first.
 */
export function scaleSteps(
  kind: 'sequential' | 'diverging',
  theme?: Pick<AppTheme, 'mode'> | ThemeMode,
): ChartColorToken[] {
  const mode = resolveMode(theme);
  const palette =
    kind === 'sequential'
      ? SEQUENTIAL_SCALE_PALETTES[mode]
      : DIVERGING_SCALE_PALETTES[mode];
  return [...palette];
}
