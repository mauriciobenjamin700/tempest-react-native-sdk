/**
 * Computes an integer-only `{ now, max }` pair for `aria-valuenow` /
 * `aria-valuemax`.
 *
 * When `value` and `max` are both integers with `max > 0`, the raw value is
 * clamped to `0..max` so screen readers report exact counts (e.g. `30` of `60`).
 * Otherwise (fractional ranges like `0.5` of `1`, `NaN`, or `max <= 0`), it
 * falls back to the rounded `0..100` percentage because iOS ignores fractional
 * `accessibilityValue` and Android truncates it.
 */
export function accessibleRange(
  value: number,
  max: number,
  pct: number
): { now: number; max: number } {
  if (Number.isInteger(value) && Number.isInteger(max) && max > 0) {
    return {
      now: Math.max(0, Math.min(max, value)),
      max,
    };
  }
  return {
    now: Math.round(pct),
    max: 100,
  };
}
