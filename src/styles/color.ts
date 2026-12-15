/**
 * A color in the OKLCH space: perceptual lightness, chroma and hue.
 */
export interface Oklch {
  l: number;
  c: number;
  h: number;
}

/**
 * The ten steps of a Tempest tint scale, lightest to darkest in light mode.
 */
export type ScaleStep = 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;

/**
 * A generated tint scale, keyed by step.
 */
export type ColorScale = Record<ScaleStep, string>;

/**
 * Options for {@link createColorScale}.
 *
 * `anchor` (default `true`) pins step `500` to the input color's exact
 * lightness, which is right for a brand color and wrong for a neutral.
 * `neutral` (default `false`) switches to the wider neutral lightness curve
 * that keeps muted text readable on the darkest surface.
 */
export interface ColorScaleOptions {
  anchor?: boolean;
  neutral?: boolean;
}

/**
 * Steps of a tint scale in emission order.
 *
 * Ported from tempest-react-sdk's `SCALE_STEPS`.
 */
export const COLOR_SCALE_STEPS: readonly ScaleStep[] = [
  50, 100, 200, 300, 400, 500, 600, 700, 800, 900,
];

/**
 * Target OKLCH lightness per step for a brand ramp in light mode.
 *
 * Ported from tempest-react-sdk's `LIGHT_LIGHTNESS`.
 */
export const BRAND_LIGHT_LIGHTNESS: Readonly<Record<ScaleStep, number>> = {
  50: 0.966,
  100: 0.923,
  200: 0.844,
  300: 0.743,
  400: 0.642,
  500: 0.563,
  600: 0.48,
  700: 0.391,
  800: 0.325,
  900: 0.251,
};

/**
 * Target OKLCH lightness per step for a brand ramp in dark mode. The ramp is
 * inverted: `50` is the darkest tint and `900` the lightest.
 *
 * Ported from tempest-react-sdk's `DARK_LIGHTNESS`.
 */
export const BRAND_DARK_LIGHTNESS: Readonly<Record<ScaleStep, number>> = {
  50: 0.238,
  100: 0.288,
  200: 0.362,
  300: 0.452,
  400: 0.544,
  500: 0.632,
  600: 0.712,
  700: 0.788,
  800: 0.862,
  900: 0.928,
};

/**
 * Target OKLCH lightness per step for a neutral ramp in light mode, wider than
 * the brand curve at both ends.
 *
 * Ported from tempest-react-sdk's `NEUTRAL_LIGHT_LIGHTNESS`.
 */
export const NEUTRAL_LIGHT_LIGHTNESS: Readonly<Record<ScaleStep, number>> = {
  50: 0.982,
  100: 0.963,
  200: 0.927,
  300: 0.872,
  400: 0.71,
  500: 0.544,
  600: 0.442,
  700: 0.369,
  800: 0.278,
  900: 0.21,
};

/**
 * Target OKLCH lightness per step for a neutral ramp in dark mode: `50` is the
 * page background and `900` is text-grade.
 *
 * Ported from tempest-react-sdk's `NEUTRAL_DARK_LIGHTNESS`.
 */
export const NEUTRAL_DARK_LIGHTNESS: Readonly<Record<ScaleStep, number>> = {
  50: 0.159,
  100: 0.205,
  200: 0.254,
  300: 0.314,
  400: 0.381,
  500: 0.5,
  600: 0.571,
  700: 0.762,
  800: 0.86,
  900: 0.964,
};

/**
 * Chroma multiplier per step, relative to the input color's chroma. Peaks
 * around `500`–`600` and falls off at both ends, where tints leave the sRGB
 * gamut or turn muddy.
 *
 * Ported from tempest-react-sdk's `CHROMA_CURVE`.
 */
export const CHROMA_CURVE: Readonly<Record<ScaleStep, number>> = {
  50: 0.18,
  100: 0.34,
  200: 0.6,
  300: 0.82,
  400: 0.95,
  500: 1,
  600: 0.98,
  700: 0.88,
  800: 0.74,
  900: 0.58,
};

/**
 * Lightest lightness an anchored ramp may reach.
 *
 * Ported from tempest-react-sdk's `LIGHTNESS_CEILING`.
 */
export const LIGHTNESS_CEILING = 0.985;

/**
 * Darkest lightness an anchored ramp may reach.
 *
 * Ported from tempest-react-sdk's `LIGHTNESS_FLOOR`.
 */
export const LIGHTNESS_FLOOR = 0.12;

/**
 * Dark foreground used by {@link readableForeground} when none is given.
 *
 * Ported from tempest-react-sdk's `readableForeground` default `dark` argument.
 */
export const DEFAULT_DARK_FOREGROUND = '#101828';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalizeHex(hex: string): string {
  const raw = hex.trim().replace(/^#/, '');
  const expanded =
    raw.length === 3 || raw.length === 4
      ? raw
          .slice(0, 3)
          .split('')
          .map((char) => char + char)
          .join('')
      : raw.slice(0, 6);
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    throw new Error(`Invalid hex color: "${hex}"`);
  }
  return `#${expanded.toLowerCase()}`;
}

/**
 * Parses a hex color (`#abc`, `#abcd`, `#aabbcc` or `#aabbccdd`; alpha is
 * ignored) into sRGB channels in the `0`–`1` range.
 *
 * @throws {Error} When the input is not a hex color.
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = normalizeHex(hex).slice(1);
  return {
    r: parseInt(normalized.slice(0, 2), 16) / 255,
    g: parseInt(normalized.slice(2, 4), 16) / 255,
    b: parseInt(normalized.slice(4, 6), 16) / 255,
  };
}

/**
 * Serializes sRGB channels (`0`–`1`, clamped) to a lowercase `#rrggbb` string.
 */
export function rgbToHex(r: number, g: number, b: number): string {
  const channel = (value: number): string =>
    Math.round(clamp(value, 0, 1) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

function srgbToLinear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
}

function linearToSrgb(channel: number): number {
  return channel <= 0.0031308 ? channel * 12.92 : 1.055 * Math.pow(channel, 1 / 2.4) - 0.055;
}

/**
 * Converts a hex color to OKLCH. Hue is `0` for achromatic colors.
 */
export function hexToOklch(hex: string): Oklch {
  const { r, g, b } = hexToRgb(hex);
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const long = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const medium = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const short = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  const l = 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short;
  const a = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short;
  const bAxis = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short;

  const c = Math.sqrt(a * a + bAxis * bAxis);
  const hue = c < 1e-6 ? 0 : (Math.atan2(bAxis, a) * 180) / Math.PI;

  return { l, c, h: hue < 0 ? hue + 360 : hue };
}

function oklchToLinearRgb({ l, c, h }: Oklch): { r: number; g: number; b: number } {
  const hRad = (h * Math.PI) / 180;
  const a = Math.cos(hRad) * c;
  const bAxis = Math.sin(hRad) * c;

  const long = (l + 0.3963377774 * a + 0.2158037573 * bAxis) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * bAxis) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * bAxis) ** 3;

  return {
    r: 4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    g: -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    b: -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  };
}

function inGamut({ r, g, b }: { r: number; g: number; b: number }): boolean {
  const epsilon = 1e-4;
  return (
    r >= -epsilon &&
    r <= 1 + epsilon &&
    g >= -epsilon &&
    g <= 1 + epsilon &&
    b >= -epsilon &&
    b <= 1 + epsilon
  );
}

/**
 * Converts OKLCH to a hex color, reducing chroma until the result fits sRGB.
 *
 * Lightness and hue are preserved: desaturating is far less noticeable than
 * shifting either of them, which a naive channel clamp would do.
 */
export function oklchToHex(color: Oklch): string {
  let chroma = Math.max(0, color.c);
  let rgb = oklchToLinearRgb({ ...color, c: chroma });

  for (let i = 0; i < 24 && !inGamut(rgb); i += 1) {
    chroma *= 0.9;
    rgb = oklchToLinearRgb({ ...color, c: chroma });
  }

  return rgbToHex(linearToSrgb(rgb.r), linearToSrgb(rgb.g), linearToSrgb(rgb.b));
}

function anchorLightnessAt500(
  targets: Readonly<Record<ScaleStep, number>>,
  anchor: number,
  mode: 'light' | 'dark'
): Record<ScaleStep, number> {
  const anchored = {} as Record<ScaleStep, number>;
  const base = targets[500];
  const lightEnd = mode === 'dark' ? targets[900] : targets[50];
  const darkEnd = mode === 'dark' ? targets[50] : targets[900];

  const top = Math.min(LIGHTNESS_CEILING, Math.max(lightEnd, anchor + 0.05));
  const bottom = Math.max(LIGHTNESS_FLOOR, Math.min(darkEnd, anchor - 0.05));

  for (const step of COLOR_SCALE_STEPS) {
    const target = targets[step];
    if (target === base) {
      anchored[step] = anchor;
    } else if (target > base) {
      const ratio = (target - base) / (lightEnd - base);
      anchored[step] = anchor + ratio * (top - anchor);
    } else {
      const ratio = (base - target) / (base - darkEnd);
      anchored[step] = anchor - ratio * (anchor - bottom);
    }
  }

  return anchored;
}

/**
 * Builds a ten-step tint scale from a single color, in OKLCH so the ramp is
 * perceptually even.
 *
 * The input hue is kept throughout and its chroma sets the intensity of the
 * whole ramp. In `"dark"` mode the ramp is inverted (`50` darkest, `900`
 * lightest), matching how the dark theme consumes it.
 *
 * @param hex - Any hex color, the intended `500` step.
 * @param mode - `"light"` for a light→dark ramp, `"dark"` for the inverted ramp.
 * @param options - See {@link ColorScaleOptions}.
 */
export function createColorScale(
  hex: string,
  mode: 'light' | 'dark' = 'light',
  options: ColorScaleOptions = {}
): ColorScale {
  const base = hexToOklch(hex);
  const targets = options.neutral
    ? mode === 'dark'
      ? NEUTRAL_DARK_LIGHTNESS
      : NEUTRAL_LIGHT_LIGHTNESS
    : mode === 'dark'
      ? BRAND_DARK_LIGHTNESS
      : BRAND_LIGHT_LIGHTNESS;
  const lightness =
    options.anchor === false ? targets : anchorLightnessAt500(targets, base.l, mode);
  const scale = {} as ColorScale;

  for (const step of COLOR_SCALE_STEPS) {
    scale[step] = oklchToHex({
      l: lightness[step],
      c: base.c * CHROMA_CURVE[step],
      h: base.h,
    });
  }

  return scale;
}

/**
 * WCAG 2.x relative luminance of a hex color, `0` (black) to `1` (white).
 */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

/**
 * WCAG 2.x contrast ratio between two hex colors, from `1` to `21`.
 */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Picks whichever of two foregrounds has the higher contrast over a
 * background. Hardcoding white would silently produce unreadable labels on
 * light brands (yellow, lime, cyan).
 *
 * @param background - Hex background color.
 * @param light - Light candidate. Default `#ffffff`.
 * @param dark - Dark candidate. Default {@link DEFAULT_DARK_FOREGROUND}.
 */
export function readableForeground(
  background: string,
  light = '#ffffff',
  dark = DEFAULT_DARK_FOREGROUND
): string {
  return contrastRatio(background, light) >= contrastRatio(background, dark) ? light : dark;
}

/**
 * Formats a hex color as `rgb(r g b / alpha)` (CSS Color 4 syntax, accepted by
 * React Native's color parser on Android, iOS and web).
 */
export function hexToRgbaString(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const channel = (value: number): number => Math.round(clamp(value, 0, 1) * 255);
  return `rgb(${channel(r)} ${channel(g)} ${channel(b)} / ${clamp(alpha, 0, 1)})`;
}
