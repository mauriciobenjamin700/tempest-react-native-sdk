/** Scale shared by `Slider` and `RangeSlider`: bounds and the snapping step. */
export type SliderScale = {
  min: number;
  max: number;
  step: number;
};

/**
 * Clamps `value` into `[lower, upper]`.
 *
 * @param value - Number to bound.
 * @param lower - Inclusive lower bound.
 * @param upper - Inclusive upper bound.
 * @returns The bounded number.
 */
export function clampNumber(value: number, lower: number, upper: number): number {
  return Math.min(upper, Math.max(lower, value));
}

/**
 * Counts the decimal places of `step`, so snapped values can be rounded back
 * and `0.1 + 0.2` style float drift never reaches `onChange`.
 *
 * @param step - Step of the scale.
 * @returns Number of decimals (0 for integers).
 */
function decimalsOf(step: number): number {
  const text = String(step);
  const dot = text.indexOf('.');
  return dot === -1 ? 0 : text.length - dot - 1;
}

/**
 * Snaps `value` to the nearest step counted from `min` and clamps it into the
 * scale, matching how a native `<input type="range">` sanitizes its value.
 * A non-positive `step` disables snapping.
 *
 * @param value - Raw value.
 * @param scale - {@link SliderScale}.
 * @returns The snapped, bounded value.
 */
export function snapToStep(value: number, { min, max, step }: SliderScale): number {
  const bounded = clampNumber(value, min, max);
  if (step <= 0) {
    return bounded;
  }
  const snapped = min + Math.round((bounded - min) / step) * step;
  const rounded = Number(snapped.toFixed(decimalsOf(step)));
  return rounded > max ? rounded - step : rounded;
}

/**
 * Position of `value` along the scale as a percentage in `[0, 100]`. An empty
 * or inverted scale yields `0` instead of `NaN`.
 *
 * @param value - Current value.
 * @param min - Lower bound.
 * @param max - Upper bound.
 * @returns The percentage.
 */
export function percentOf(value: number, min: number, max: number): number {
  const range = max - min;
  if (range <= 0) {
    return 0;
  }
  return clampNumber(((value - min) / range) * 100, 0, 100);
}

/**
 * Converts a touch ratio along the track (`0` = start, `1` = end) into a
 * snapped scale value.
 *
 * @param ratio - Ratio along the track, clamped into `[0, 1]`.
 * @param scale - {@link SliderScale}.
 * @returns The snapped value.
 */
export function valueFromRatio(ratio: number, scale: SliderScale): number {
  const bounded = clampNumber(ratio, 0, 1);
  return snapToStep(scale.min + bounded * (scale.max - scale.min), scale);
}

/**
 * Resolves the value a key press moves a slider thumb to, following the ARIA
 * APG slider contract the native `<input type="range">` implements: arrows
 * move one step, PageUp/PageDown a tenth of the range (at least one step),
 * Home/End jump to the bounds. `lower`/`upper` let a range thumb stop at the
 * other thumb.
 *
 * @param key - DOM `KeyboardEvent.key` (also the RN hardware-keyboard key).
 * @param value - Current value.
 * @param scale - {@link SliderScale}.
 * @param lower - Lowest value this thumb may take. Defaults to `scale.min`.
 * @param upper - Highest value this thumb may take. Defaults to `scale.max`.
 * @returns The next value, or `null` when the key is not a slider key.
 */
export function valueForKey(
  key: string,
  value: number,
  scale: SliderScale,
  lower: number = scale.min,
  upper: number = scale.max
): number | null {
  const page = Math.max(scale.step, (scale.max - scale.min) / 10);
  const deltas: Record<string, number> = {
    ArrowRight: scale.step,
    ArrowUp: scale.step,
    ArrowLeft: -scale.step,
    ArrowDown: -scale.step,
    PageUp: page,
    PageDown: -page,
  };
  if (key === 'Home') {
    return lower;
  }
  if (key === 'End') {
    return upper;
  }
  const delta = deltas[key];
  if (delta === undefined) {
    return null;
  }
  return clampNumber(snapToStep(value + delta, scale), lower, upper);
}
