import type { ChartData } from './types';

/** A point in the chart's own pixel space. */
export type ChartPoint = { x: number; y: number };

/** The plot box: where the marks go, axes excluded. */
export type PlotBox = { left: number; top: number; width: number; height: number };

/**
 * Reads a numeric cell, treating anything that is not a finite number as
 * missing. A string such as `"12"` is accepted because JSON APIs often send
 * numbers as text; the web SDK (recharts) coerces the same way.
 *
 * @param row - One data row.
 * @param key - Column to read.
 * @returns The number, or `null` when the cell is absent or not numeric.
 */
export function cellValue(row: Record<string, string | number>, key: string): number | null {
  const raw = row[key];
  const value = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
  return Number.isFinite(value) ? value : null;
}

/**
 * The value domain the axis must cover. Zero is always included, so bars and
 * areas grow from a real baseline; stacked series are summed per row
 * (positives and negatives separately, as recharts stacks them).
 *
 * @param data - Rows to plot.
 * @param categories - Series keys.
 * @param stack - Whether series stack on each other.
 * @returns `[min, max]`, never an empty range.
 */
export function valueDomain(
  data: ChartData,
  categories: readonly string[],
  stack: boolean,
  referenceLines?: readonly { y: number }[],
): [number, number] {
  let min = 0;
  let max = 0;
  for (const row of data) {
    let positive = 0;
    let negative = 0;
    for (const category of categories) {
      const value = cellValue(row, category);
      if (value === null) continue;
      if (stack) {
        if (value >= 0) positive += value;
        else negative += value;
      } else {
        min = Math.min(min, value);
        max = Math.max(max, value);
      }
    }
    if (stack) {
      min = Math.min(min, negative);
      max = Math.max(max, positive);
    }
  }
  if (referenceLines) {
    for (const line of referenceLines) {
      if (Number.isFinite(line.y)) {
        min = Math.min(min, line.y);
        max = Math.max(max, line.y);
      }
    }
  }
  if (min === max) {
    return [min, min + 1];
  }
  return [min, max];
}

/**
 * "Nice" tick values covering a domain: steps of 1, 2, 2.5 or 5 times a power of
 * ten, the same family recharts picks, so an axis reads 0 · 250 · 500 instead of
 * 0 · 237 · 474.
 *
 * @param min - Domain low end.
 * @param max - Domain high end.
 * @param count - Target number of intervals. Default 4.
 * @returns Ascending ticks; the first is `<= min` and the last `>= max`.
 */
export function niceTicks(min: number, max: number, count = 4): number[] {
  const span = max - min;
  if (!Number.isFinite(span) || span <= 0) {
    return [min];
  }
  const rough = span / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((candidate) => candidate >= rough) ?? rough;
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let value = start; value <= end + step / 2; value += step) {
    ticks.push(Number(value.toFixed(10)));
  }
  return ticks;
}

/**
 * A linear scale from value space onto the plot's vertical pixels.
 *
 * @param domain - `[min, max]` value range.
 * @param box - The plot box.
 * @returns Maps a value to its `y` pixel (larger values sit higher).
 */
export function linearY(domain: [number, number], box: PlotBox): (value: number) => number {
  const [lo, hi] = domain;
  const span = hi - lo || 1;
  return (value) => box.top + box.height - ((value - lo) / span) * box.height;
}

/**
 * Center of each row's band along the category axis.
 *
 * @param count - Number of rows.
 * @param box - The plot box.
 * @returns Band width and the `x` center of each band.
 */
export function bands(count: number, box: PlotBox): { width: number; centers: number[] } {
  const width = count > 0 ? box.width / count : box.width;
  return {
    width,
    centers: Array.from({ length: count }, (_, index) => box.left + width * (index + 0.5)),
  };
}

/**
 * An SVG path through the points as a monotone cubic curve (Steffen's method,
 * as d3's `curveMonotoneX`, which recharts' `type="monotone"` draws): smooth, yet it never
 * overshoots a local minimum or maximum, so a dip to zero is not drawn below
 * zero.
 *
 * @param points - Points ordered by `x`.
 * @returns The `d` attribute, empty for no points.
 */
export function monotonePath(points: readonly ChartPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M${points[0].x},${points[0].y}`;
  if (points.length === 2) return `M${points[0].x},${points[0].y}L${points[1].x},${points[1].y}`;
  const n = points.length;
  const widths: number[] = [];
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const dx = points[i + 1].x - points[i].x;
    widths.push(dx);
    slopes.push(dx === 0 ? 0 : (points[i + 1].y - points[i].y) / dx);
  }
  const tangents: number[] = new Array<number>(n).fill(0);
  for (let i = 1; i < n - 1; i += 1) {
    const s0 = slopes[i - 1];
    const s1 = slopes[i];
    const p = (s0 * widths[i] + s1 * widths[i - 1]) / (widths[i - 1] + widths[i] || 1);
    tangents[i] = (Math.sign(s0) + Math.sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0;
  }
  tangents[0] = (3 * slopes[0] - tangents[1]) / 2;
  tangents[n - 1] = (3 * slopes[n - 2] - tangents[n - 2]) / 2;
  let d = `M${points[0].x},${points[0].y}`;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const h = (p1.x - p0.x) / 3;
    d += `C${p0.x + h},${p0.y + h * tangents[i]},${p1.x - h},${p1.y - h * tangents[i + 1]},${p1.x},${p1.y}`;
  }
  return d;
}

/**
 * Closes a curve into an area down to a lower edge: a flat baseline, or the
 * top of the series below it when stacking.
 *
 * @param top - Upper edge points, ordered by `x`.
 * @param bottom - Lower edge points, same `x` positions.
 * @returns The `d` attribute, empty for no points.
 */
export function areaPath(top: readonly ChartPoint[], bottom: readonly ChartPoint[]): string {
  if (top.length === 0) return '';
  const upper = monotonePath(top);
  const lower = [...bottom].reverse();
  const back = lower.map((point) => `L${point.x},${point.y}`).join('');
  return `${upper}${back}Z`;
}

/** One pie slice, angles in radians clockwise from 12 o'clock. */
export type PieSlice = { index: number; value: number; start: number; end: number; path: string };

/**
 * Pie or donut slices, in row order, starting at 12 o'clock and going
 * clockwise. Non-positive and non-numeric values get no slice (a negative
 * share is not drawable), but keep their row index so colors stay aligned
 * with the legend.
 *
 * @param values - One value per row (`null` when missing).
 * @param cx - Center x.
 * @param cy - Center y.
 * @param outer - Outer radius.
 * @param inner - Inner radius; `0` draws a full pie.
 * @returns The slices with their SVG paths.
 */
export function pieSlices(
  values: readonly (number | null)[],
  cx: number,
  cy: number,
  outer: number,
  inner: number
): PieSlice[] {
  const total = values.reduce<number>((sum, value) => sum + (value !== null && value > 0 ? value : 0), 0);
  if (total <= 0) return [];
  const slices: PieSlice[] = [];
  let angle = 0;
  values.forEach((value, index) => {
    if (value === null || value <= 0) return;
    const sweep = (value / total) * Math.PI * 2;
    slices.push({ index, value, start: angle, end: angle + sweep, path: arcPath(cx, cy, outer, inner, angle, angle + sweep) });
    angle += sweep;
  });
  return slices;
}

/**
 * SVG path of an annular sector. A full circle is drawn as two half arcs,
 * because an arc whose start equals its end draws nothing.
 */
function arcPath(cx: number, cy: number, outer: number, inner: number, start: number, end: number): string {
  if (end - start >= Math.PI * 2 - 1e-9) {
    const mid = start + Math.PI;
    return `${arcPath(cx, cy, outer, inner, start, mid)}${arcPath(cx, cy, outer, inner, mid, end)}`;
  }
  const at = (radius: number, angle: number): string =>
    `${cx + radius * Math.sin(angle)},${cy - radius * Math.cos(angle)}`;
  const large = end - start > Math.PI ? 1 : 0;
  const outerArc = `M${at(outer, start)}A${outer},${outer} 0 ${large} 1 ${at(outer, end)}`;
  if (inner <= 0) {
    return `${outerArc}L${cx},${cy}Z`;
  }
  return `${outerArc}L${at(inner, end)}A${inner},${inner} 0 ${large} 0 ${at(inner, start)}Z`;
}

/**
 * Width the value axis needs for its labels, the native stand-in for
 * recharts' `width="auto"`, which measures rendered DOM text. React Native
 * cannot measure text synchronously, so this estimates from the label length
 * at the caption font size.
 *
 * @param labels - Formatted tick labels.
 * @returns Axis width in px.
 */
export function estimateAxisWidth(labels: readonly string[]): number {
  const longest = labels.reduce((max, label) => Math.max(max, label.length), 0);
  return Math.ceil(longest * 7 + 12);
}
