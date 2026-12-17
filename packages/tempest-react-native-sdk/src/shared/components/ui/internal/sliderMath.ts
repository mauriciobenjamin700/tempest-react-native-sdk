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
 * Counts the decimal places of `n`, supporting scientific notation (e.g. `1e-7`)
 * and clamping to `[0, 100]` (the valid range for `Number.prototype.toFixed`).
 *
 * @param n - Number to inspect.
 * @returns Number of decimals (0 for integers or non-finite values).
 */
function decimalsOf(n: number): number {
  if (!Number.isFinite(n)) {
    return 0;
  }
  const [mantissa, exponent] = String(n).split(/[eE]/);
  const dot = mantissa.indexOf('.');
  const mantissaDecimals = dot === -1 ? 0 : mantissa.length - dot - 1;
  const exp = exponent ? Number(exponent) : 0;
  return clampNumber(mantissaDecimals - exp, 0, 100);
}

/**
 * Rounds `value` to the highest number of decimal places among `references`,
 * eliminating floating-point drift such as `0.1 + 0.2`.
 *
 * @param value - Number to round.
 * @param references - Reference numbers whose precision should be preserved.
 * @returns The rounded number.
 */
export function roundLike(value: number, ...references: number[]): number {
  const decimals = references.reduce((max, ref) => Math.max(max, decimalsOf(ref)), 0);
  return Number(value.toFixed(decimals));
}

/**
 * Snaps `value` to the nearest step counted from `min` and clamps it into the
 * scale, matching how a native `<input type="range">` sanitizes its value.
 * Returns `min` when `max <= min`; a non-positive `step` disables snapping.
 *
 * @param value - Raw value.
 * @param scale - {@link SliderScale}.
 * @returns The snapped, bounded value.
 */
export function snapToStep(value: number, { min, max, step }: SliderScale): number {
  if (max <= min) {
    return min;
  }
  const bounded = clampNumber(value, min, max);
  if (step <= 0) {
    return bounded;
  }
  const steps = Math.round((bounded - min) / step);
  const rounded = roundLike(min + steps * step, min, step);
  return rounded > max ? roundLike(min + (steps - 1) * step, min, step) : rounded;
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
 * Moves `value` by one step (or 1% of the range when `step <= 0`) in `direction`,
 * snaps to the scale, and clamps into `[lower, upper]`.
 *
 * @param value - Current value.
 * @param direction - `1` to increment, `-1` to decrement.
 * @param scale - {@link SliderScale}.
 * @param lower - Lowest value allowed. Defaults to `scale.min`.
 * @param upper - Highest value allowed. Defaults to `scale.max`.
 * @returns The next snapped and bounded value.
 */
export function nudgeValue(
  value: number,
  direction: 1 | -1,
  scale: SliderScale,
  lower: number = scale.min,
  upper: number = scale.max
): number {
  if (scale.max <= scale.min) {
    return scale.min;
  }
  const step = scale.step > 0 ? scale.step : (scale.max - scale.min) / 100;
  const delta = direction * step;
  const next = roundLike(value + delta, value, delta);
  return clampNumber(snapToStep(next, scale), lower, upper);
}

/**
 * Resolves the value a key press moves a slider thumb to, following the ARIA
 * APG slider contract the native `<input type="range">` implements: arrows
 * move one step (or 1% of the range when `step <= 0`), PageUp/PageDown a tenth
 * of the range (at least one step), Home/End jump to the bounds (snapping `End`
 * to the scale). `lower`/`upper` let a range thumb stop at the other thumb.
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
  if (key === 'ArrowRight' || key === 'ArrowUp') {
    return nudgeValue(value, 1, scale, lower, upper);
  }
  if (key === 'ArrowLeft' || key === 'ArrowDown') {
    return nudgeValue(value, -1, scale, lower, upper);
  }
  if (key === 'Home') {
    return lower;
  }
  if (key === 'End') {
    return clampNumber(snapToStep(upper, scale), lower, upper);
  }
  if (key === 'PageUp' || key === 'PageDown') {
    const page = Math.max(scale.step, (scale.max - scale.min) / 10);
    const delta = key === 'PageUp' ? page : -page;
    const next = roundLike(value + delta, value, delta);
    return clampNumber(snapToStep(next, scale), lower, upper);
  }
  return null;
}
