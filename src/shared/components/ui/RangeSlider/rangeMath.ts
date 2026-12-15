/** Two-thumb value: `[low, high]`, with `low <= high`. */
export type RangeValue = [number, number];

/** Which thumb of a `RangeSlider` a gesture moves. */
export type RangeThumb = 'low' | 'high';

/**
 * Picks the thumb a touch at `target` should move: the nearest one. When the
 * thumbs overlap, a touch above them grabs `high` and anything else `low`, so
 * the pair can always be pulled apart.
 *
 * @param target - Value under the touch.
 * @param value - Current `[low, high]`.
 * @returns The thumb to move.
 */
export function nearestThumb(target: number, [low, high]: RangeValue): RangeThumb {
  if (low === high) {
    return target > high ? 'high' : 'low';
  }
  return Math.abs(target - low) <= Math.abs(target - high) ? 'low' : 'high';
}

/**
 * Moves one thumb to `next` without crossing the other, like the web SDK
 * `handleLow` / `handleHigh`.
 *
 * @param thumb - Thumb being moved.
 * @param next - Requested value for that thumb.
 * @param value - Current `[low, high]`.
 * @returns The next pair.
 */
export function moveThumb(thumb: RangeThumb, next: number, [low, high]: RangeValue): RangeValue {
  return thumb === 'low' ? [Math.min(next, high), high] : [low, Math.max(next, low)];
}
