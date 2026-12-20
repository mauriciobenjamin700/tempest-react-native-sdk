/** 2D coordinate inside an SVG chart canvas. */
export type RadarPoint = {
  x: number;
  y: number;
};

/**
 * Computes the angle in radians for a radial axis, starting at 12 o'clock and
 * advancing clockwise.
 *
 * @param index Axis index (0-based).
 * @param count Total number of axes.
 * @returns Angle in radians.
 */
export function radarAxisAngle(index: number, count: number): number {
  if (count <= 0) return -Math.PI / 2;
  return -Math.PI / 2 + (index * 2 * Math.PI) / count;
}

/**
 * Converts a polar coordinate to Cartesian SVG coordinates.
 *
 * @param cx Center X coordinate.
 * @param cy Center Y coordinate.
 * @param radius Distance from center.
 * @param angle Angle in radians.
 * @returns The Cartesian point.
 */
export function polarPoint(
  cx: number,
  cy: number,
  radius: number,
  angle: number,
): RadarPoint {
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

/**
 * Computes the vertices of a radar series polygon.
 *
 * Non-finite, `null` or negative values clamp to `0` at the center so a single
 * missing metric never breaks the polygon path.
 *
 * @param values Numeric value per axis (or `null` when missing).
 * @param max Maximum radial scale value.
 * @param cx Center X coordinate.
 * @param cy Center Y coordinate.
 * @param radius Outer chart radius in pixels.
 * @returns One vertex per axis.
 */
export function radarPolygonPoints(
  values: (number | null)[],
  max: number,
  cx: number,
  cy: number,
  radius: number,
): RadarPoint[] {
  const safeMax = max > 0 && Number.isFinite(max) ? max : 1;
  return values.map((raw, index) => {
    const value = raw !== null && Number.isFinite(raw) ? Math.max(0, raw) : 0;
    const ratio = Math.min(1, value / safeMax);
    return polarPoint(cx, cy, radius * ratio, radarAxisAngle(index, values.length));
  });
}

/**
 * Serializes polygon vertices into the SVG `points` attribute format.
 *
 * @param points Vertices to format.
 * @returns Space-separated `x,y` pairs rounded to two decimal places.
 */
export function formatPoints(points: RadarPoint[]): string {
  return points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
}

/**
 * Computes concentric polygonal grid rings for the radar background.
 *
 * @param axisCount Number of radial axes.
 * @param levels Number of concentric rings.
 * @param cx Center X coordinate.
 * @param cy Center Y coordinate.
 * @param radius Outer radius.
 * @returns Array of rings, each containing `axisCount` vertices.
 */
export function radarGridRings(
  axisCount: number,
  levels: number,
  cx: number,
  cy: number,
  radius: number,
): RadarPoint[][] {
  if (axisCount < 3 || levels <= 0) return [];
  return Array.from({ length: levels }, (_, levelIndex) => {
    const ringRadius = (radius * (levelIndex + 1)) / levels;
    return Array.from({ length: axisCount }, (_, axisIndex) =>
      polarPoint(cx, cy, ringRadius, radarAxisAngle(axisIndex, axisCount)),
    );
  });
}

/**
 * Computes a nice positive radial domain maximum for a radar chart.
 *
 * @param values All plotted numeric values across every series.
 * @returns The largest positive value, or `1` when all values are zero/missing.
 */
export function radarMaxValue(values: (number | null)[]): number {
  let max = 0;
  for (const value of values) {
    if (value !== null && Number.isFinite(value) && value > max) {
      max = value;
    }
  }
  return max > 0 ? max : 1;
}
