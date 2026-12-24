import {
  contrastRatio,
  createColorScale,
  hexToRgbaString,
  readableForeground,
  type ColorScale,
  type ScaleStep,
} from './color';
import type { Palette } from './tokens';

/**
 * The native color tokens every theme carries (`Palette.light` keys).
 */
export type NativeThemeColors = {
  [K in keyof typeof Palette.light]: string;
};

/**
 * Status token families that `createTheme` can regenerate.
 */
export type ThemeStatus = 'success' | 'warning' | 'danger' | 'info';

type StatusFamily<S extends ThemeStatus> = {
  [K in `${S}Fg` | `${S}Bg` | `${S}Border` | `${S}Solid` | `${S}OnSolid`]: string;
};

/**
 * The web SDK `--tempest-*` color token names, camel-cased (`--tempest-surface-2`
 * becomes `surface2`, `--tempest-primary-on-soft` becomes `primaryOnSoft`).
 *
 * They are extra keys on `theme.colors`, next to the native ones. Tokens whose
 * meaning already existed natively are aliases of it (`primary` = `accent`,
 * `bg` = `background`, `primarySoft` = `accentTint`, `successBg` =
 * `successTint`). Divergence: the native `textMuted` predates this alignment
 * and keeps its value, which matches the web `--tempest-text-subtle`; the web
 * `--tempest-text-muted` role is the native `textSecondary`.
 */
export type TempestColorTokens = {
  bg: string;
  surface2: string;
  surface3: string;
  borderStrong: string;
  textSubtle: string;
  textOnPrimary: string;
  primary: string;
  primaryHover: string;
  primaryActive: string;
  primarySoft: string;
  primarySoftHover: string;
  primaryOnSoft: string;
  primaryForeground: string;
  primarySolid: string;
  primaryOnSolid: string;
  focusRingColor: string;
  selectedIndicator: string;
  neutralSolid: string;
  neutralOnSolid: string;
  dangerHover: string;
  info: string;
  infoTint: string;
  chart1: string;
  chart2: string;
  chart3: string;
  chart4: string;
  chart5: string;
  chart6: string;
  chart7: string;
  chart8: string;
  chartGrid: string;
  chartAxis: string;
} & StatusFamily<'success'> &
  StatusFamily<'warning'> &
  StatusFamily<'danger'> &
  StatusFamily<'info'>;

/**
 * The four status families, in emission order.
 *
 * Ported from tempest-react-sdk's `THEME_STATUSES`.
 */
export const THEME_STATUSES: readonly ThemeStatus[] = ['success', 'warning', 'danger', 'info'];

/**
 * Dark ink for content sitting on a saturated fill: near-black tinted warm so
 * it reads as part of the swatch.
 *
 * Ported from tempest-react-sdk's `ON_SOLID_INK`.
 */
export const ON_SOLID_INK = '#1f0606';

/**
 * Minimum contrast for body text, WCAG 2.x AA.
 *
 * Ported from tempest-react-sdk's `AA_TEXT_CONTRAST`.
 */
export const AA_TEXT_CONTRAST = 4.5;

/**
 * Minimum contrast for a non-text indicator, WCAG 2.2 SC 1.4.11.
 *
 * Ported from tempest-react-sdk's `INDICATOR_CONTRAST`.
 */
export const INDICATOR_CONTRAST = 3;

/**
 * Ramp steps tried for `primarySolid`, in order, per scheme. They start where
 * the status solids sit (600 light, 500 dark) and move toward more contrast
 * with the ink the fill ends up carrying: darker under white in light, lighter
 * under the dark ink in dark (the dark ramp is inverted).
 *
 * Native-only: the web SDK paints its primary button on `--tempest-primary`.
 */
export const PRIMARY_SOLID_CANDIDATES: Readonly<Record<'light' | 'dark', readonly ScaleStep[]>> = {
  light: [600, 700, 800, 900],
  dark: [500, 600, 700, 800],
};

/**
 * Ramp steps tried for the focus ring, in order. Walking up the ramp moves away
 * from the surfaces in both schemes because the dark ramp is inverted.
 *
 * Ported from tempest-react-sdk's `FOCUS_RING_CANDIDATES`.
 */
export const FOCUS_RING_CANDIDATES: readonly ScaleStep[] = [500, 600, 700, 800, 900];

/**
 * Default categorical chart series colors per scheme.
 *
 * Ported from tempest-react-sdk's `--tempest-chart-1` … `--tempest-chart-8`
 * (`src/styles/colors.css`).
 */
export const DEFAULT_CHART_COLORS: Readonly<Record<'light' | 'dark', readonly string[]>> = {
  light: [
    '#2563eb',
    '#16a34a',
    '#f59e0b',
    '#7c3aed',
    '#ec4899',
    '#06b6d4',
    '#ea580c',
    '#0f766e',
  ],
  dark: [
    '#60a5fa',
    '#4ade80',
    '#fbbf24',
    '#a78bfa',
    '#f472b6',
    '#22d3ee',
    '#fb923c',
    '#2dd4bf',
  ],
};

/**
 * Default info status color and tint per scheme; the native palette had none.
 *
 * Ported from tempest-react-sdk's `--tempest-info` and `--tempest-info-bg`
 * (`src/styles/colors.css`).
 */
export const DEFAULT_INFO_COLORS: Readonly<
  Record<'light' | 'dark', { info: string; infoTint: string }>
> = {
  light: { info: '#1d4ed8', infoTint: '#dbeafe' },
  dark: { info: '#60a5fa', infoTint: '#0a1730' },
};

/**
 * Default `surface3` and `borderStrong` per scheme; the native palette had no
 * third surface nor strong border.
 *
 * Ported from tempest-react-sdk's `--tempest-surface-3` and
 * `--tempest-border-strong` (`src/styles/colors.css`).
 */
export const DEFAULT_NEUTRAL_EXTRAS: Readonly<
  Record<'light' | 'dark', { surface3: string; borderStrong: string }>
> = {
  light: { surface3: '#e4e7ec', borderStrong: '#d0d5dd' },
  dark: { surface3: '#262d3f', borderStrong: '#3a4258' },
};

/**
 * Default neutral fill that carries `neutralOnSolid` (white): the solid
 * `neutral` `Badge` and `Alert`, the `LiveRouteMap` count badge. The web SDK
 * paints them from `--tempest-gray-700`, whose ramp does not flip between
 * schemes, so the value is the same in light and dark (white measures 10.4:1
 * over it). The native palette has no gray ramp, so the step is a token here.
 *
 * Ported from tempest-react-sdk's `--tempest-gray-700` (`src/styles/colors.css`).
 */
export const DEFAULT_NEUTRAL_SOLID = '#344054';

/**
 * Web token keys that are pure aliases of a native key, as `[alias, native]`.
 * Re-synced after a native `colors` override so both names stay equal.
 */
export const TEMPEST_COLOR_ALIASES: readonly (readonly [
  keyof TempestColorTokens,
  keyof NativeThemeColors,
])[] = [
  ['bg', 'background'],
  ['surface2', 'surfaceSubtle'],
  ['textSubtle', 'textMuted'],
  ['primary', 'accent'],
  ['primarySoft', 'accentTint'],
  ['primaryForeground', 'accentText'],
  ['textOnPrimary', 'accentText'],
  ['successBg', 'successTint'],
  ['warningBg', 'warningTint'],
  ['dangerBg', 'dangerTint'],
  ['chartGrid', 'border'],
  ['chartAxis', 'textMuted'],
];

/**
 * Picks the first ramp step readable (AA) over `soft`, else the last candidate.
 */
export function pickOnSoftStep(
  scale: ColorScale,
  soft: string,
  candidates: readonly ScaleStep[]
): ScaleStep {
  for (const step of candidates) {
    if (contrastRatio(soft, scale[step]) >= AA_TEXT_CONTRAST) {
      return step;
    }
  }
  return candidates[candidates.length - 1];
}

/**
 * Picks the first ramp step whose readable ink (white or {@link ON_SOLID_INK},
 * whichever measures higher) clears {@link AA_TEXT_CONTRAST}, else the last
 * candidate. White and the ink both fall short only on a narrow mid-luminance
 * band, so the walk ends at the first or second step for real brands.
 *
 * @param scale - The brand ramp.
 * @param candidates - Steps to try, in order.
 * @returns The chosen step.
 */
export function pickSolidStep(scale: ColorScale, candidates: readonly ScaleStep[]): ScaleStep {
  for (const step of candidates) {
    const ink = readableForeground(scale[step], '#ffffff', ON_SOLID_INK);
    if (contrastRatio(scale[step], ink) >= AA_TEXT_CONTRAST) {
      return step;
    }
  }
  return candidates[candidates.length - 1];
}

/**
 * Picks the focus-ring step clearing {@link INDICATOR_CONTRAST} on every
 * surface, else the step whose weakest pairing is strongest.
 */
export function pickFocusRingStep(scale: ColorScale, surfaces: readonly string[]): ScaleStep {
  const worstCase = (step: ScaleStep): number =>
    Math.min(...surfaces.map((surface) => contrastRatio(scale[step], surface)));
  let best = FOCUS_RING_CANDIDATES[0];
  let bestRatio = -1;
  for (const step of FOCUS_RING_CANDIDATES) {
    const measured = worstCase(step);
    if (measured >= INDICATOR_CONTRAST) {
      return step;
    }
    if (measured > bestRatio) {
      best = step;
      bestRatio = measured;
    }
  }
  return best;
}

/**
 * Writes one status family from a ramp, following the web SDK's `writeStatus`
 * step mapping. `${status}` itself and the tint are written only when
 * `withBase` is set, so the native defaults can keep their own base colors.
 */
export function writeStatusTokens(
  target: Record<string, string>,
  status: ThemeStatus,
  scale: ColorScale,
  mode: 'light' | 'dark',
  withBase: boolean
): void {
  const solid = mode === 'light' ? scale[600] : scale[500];
  if (withBase) {
    target[status] = scale[700];
    target[`${status}Tint`] = scale[50];
    target[`${status}Bg`] = scale[50];
  }
  target[`${status}Fg`] = mode === 'light' ? scale[800] : scale[700];
  target[`${status}Border`] = scale[200];
  target[`${status}Solid`] = solid;
  target[`${status}OnSolid`] = readableForeground(solid, '#ffffff', ON_SOLID_INK);
  if (status === 'danger') {
    target.dangerHover = mode === 'light' ? scale[800] : scale[600];
  }
}

/**
 * Writes the primary family (`primary*`, `accent*`, focus ring, selected
 * indicator) from a brand ramp, following the web SDK's `writePrimaryAliases`.
 *
 * `primarySolid` / `primaryOnSolid` are always derived (see
 * {@link pickSolidStep}): the fill a filled control paints with text on top,
 * and the white or near-black ink that clears AA over it. `accent` and
 * `accentText` keep their role as the brand color and are not measured, so
 * the native default `#4F6EF7` (4.28:1 with white) stays as it was.
 *
 * With `withBase` the brand itself (`accent`/`primary`, the soft tint and the
 * readable foreground) is rewritten too; without it the existing values stay
 * and only the derived states are computed. `focusRingAlpha` below `1` makes
 * the ring translucent; the selected indicator always stays opaque.
 *
 * @param surfaces - The four surfaces the focus ring is measured against.
 */
export function writePrimaryTokens(
  target: Record<string, string>,
  scale: ColorScale,
  mode: 'light' | 'dark',
  surfaces: readonly string[],
  options: { withBase: boolean; focusRingAlpha?: number }
): void {
  const light = mode === 'light';
  if (options.withBase) {
    const foreground = readableForeground(scale[500]);
    target.accent = scale[500];
    target.primary = scale[500];
    target.accentTint = light ? scale[50] : scale[100];
    target.primarySoft = target.accentTint;
    target.accentText = foreground;
    target.primaryForeground = foreground;
    target.textOnPrimary = foreground;
  }
  target.primaryHover = light ? scale[600] : scale[400];
  target.primaryActive = light ? scale[700] : scale[300];
  target.primarySoftHover = light ? scale[100] : scale[200];
  const solid = scale[pickSolidStep(scale, PRIMARY_SOLID_CANDIDATES[mode])];
  target.primarySolid = solid;
  target.primaryOnSolid = readableForeground(solid, '#ffffff', ON_SOLID_INK);
  const onSoftCandidates: ScaleStep[] = light ? [600, 700, 800, 900] : [700, 800, 900];
  target.primaryOnSoft = scale[pickOnSoftStep(scale, target.primarySoft, onSoftCandidates)];
  const ring = scale[pickFocusRingStep(scale, surfaces)];
  const alpha = options.focusRingAlpha;
  target.focusRingColor =
    alpha === undefined || alpha >= 1 ? ring : hexToRgbaString(ring, alpha);
  target.selectedIndicator = ring;
}

/**
 * Writes `chart1` … `chart8`, cycling a shorter palette so no slot falls back
 * to a default that does not belong to the brand.
 */
export function writeChartTokens(target: Record<string, string>, chart: readonly string[]): void {
  for (let index = 0; index < 8; index += 1) {
    target[`chart${index + 1}`] = chart[index % chart.length];
  }
}

/**
 * Derives the web SDK token set for a native palette: direct aliases copy the
 * native value, the primary and status families are measured from ramps of
 * the native colors, and tokens with no native counterpart use the web
 * defaults.
 *
 * @param base - The native colors of one scheme.
 * @param mode - The scheme.
 */
export function deriveTempestColors(
  base: NativeThemeColors,
  mode: 'light' | 'dark'
): TempestColorTokens {
  const target: Record<string, string> = {
    ...DEFAULT_NEUTRAL_EXTRAS[mode],
    ...DEFAULT_INFO_COLORS[mode],
  };
  for (const [alias, native] of TEMPEST_COLOR_ALIASES) {
    target[alias] = base[native];
  }
  target.infoBg = target.infoTint;
  target.neutralSolid = DEFAULT_NEUTRAL_SOLID;
  target.neutralOnSolid = '#ffffff';
  writeChartTokens(target, DEFAULT_CHART_COLORS[mode]);
  const surfaces = [base.background, base.surface, base.surfaceSubtle, target.surface3];
  writePrimaryTokens(target, createColorScale(base.accent, mode), mode, surfaces, {
    withBase: false,
  });
  for (const status of THEME_STATUSES) {
    const color = status === 'info' ? target.info : base[status];
    writeStatusTokens(target, status, createColorScale(color, mode), mode, false);
  }
  return target as TempestColorTokens;
}
