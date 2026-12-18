import type { DimensionValue } from 'react-native';

/**
 * Converts the web `overscan` (rows past each edge) into a `FlatList`
 * `windowSize` (viewports, centred on the visible one).
 *
 * With a numeric height the overscan rows are turned into a fraction of the
 * viewport and rounded up per side, so at least `overscan` rows are kept on
 * each edge. A relative height (`"50%"`, `"auto"`) has no known size before
 * layout, so the `FlatList` default of 21 viewports is kept.
 *
 * @param height - Viewport height given to the list.
 * @param itemHeight - Fixed row height.
 * @param overscan - Rows to keep above and below the viewport.
 * @returns An odd `windowSize` of at least 1.
 */
export function windowSizeFor(
  height: DimensionValue,
  itemHeight: number,
  overscan: number
): number {
  if (typeof height !== 'number' || height <= 0 || itemHeight <= 0) {
    return 21;
  }
  const perSide = Math.ceil((Math.max(0, overscan) * itemHeight) / height);
  return 1 + 2 * perSide;
}
