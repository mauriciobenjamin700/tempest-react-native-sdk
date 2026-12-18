/**
 * Column count of the panel grid.
 *
 * A fixed `columns` wins; otherwise the count comes from the room the panel
 * has, like the web `repeat(auto-fill, minmax(min(100%, minFieldWidth), 1fr))`:
 * as many fields of at least `minFieldWidth` as fit, never fewer than one.
 *
 * @param width - Panel content width in dp (0 before the first layout).
 * @param minFieldWidth - Narrowest a field may get, in dp.
 * @param gap - Space between cells, in dp.
 * @param columns - Fixed column count, when given.
 * @returns At least 1.
 */
export function panelColumns(
  width: number,
  minFieldWidth: number,
  gap: number,
  columns?: number
): number {
  if (columns !== undefined) {
    return Math.max(1, Math.floor(columns));
  }
  if (width <= 0 || minFieldWidth <= 0) {
    return 1;
  }
  return Math.max(1, Math.floor((width + gap) / (minFieldWidth + gap)));
}
