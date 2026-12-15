/**
 * Column weights of a `Grid`, React Native having no CSS grid.
 *
 * A number gives that many equal columns, as `repeat(n, minmax(0, 1fr))` on
 * the web. A template string is read track by track: `Nfr` keeps its weight
 * (`"1fr 2fr"` → `[1, 2]`), `repeat(n, X)` expands to `n` tracks, and any
 * other track (`200px`, `auto`, `minmax(...)`) becomes a `1fr` column, since
 * fixed and content-sized tracks cannot be laid out with flex alone.
 *
 * `repeat(auto-fill, X)` and `repeat(auto-fit, X)` take as many equal columns
 * as fit in `availableWidth`, using the minimum of `minmax(min, max)` (or the
 * fixed track) in px/dp, like the browser. Without a measured width yet, or
 * with a minimum that is not a px length, they fall back to a single column.
 * Empty tracks are not collapsed (`auto-fit` behaves as `auto-fill`).
 *
 * @param columns - The `columns` prop after responsive resolution.
 * @param availableWidth - Measured width of the grid, for auto tracks.
 * @param gap - Column gap in dp, for auto tracks.
 * @returns One flex weight per column, at least one.
 */
export function columnWeights(
  columns: number | string | undefined,
  availableWidth?: number,
  gap = 0
): number[] {
  if (columns === undefined) return [1, 1];
  if (typeof columns === 'number') return equalColumns(columns);
  const auto = AUTO_REPEAT.exec(columns);
  if (auto) return equalColumns(autoColumnCount(auto[1], availableWidth, gap));
  const expanded = columns.replace(
    /repeat\(\s*(\d+)\s*,\s*((?:[^()]|\([^()]*\))+)\)/g,
    (_match, count: string, track: string) => Array(Number(count)).fill(track.trim()).join(' ')
  );
  const tracks = expanded.match(/(?:[^\s(]+\([^)]*\)|[^\s]+)/g) ?? [];
  const weights = tracks.map((track) => {
    const fr = /^(\d*\.?\d+)fr$/.exec(track);
    return fr ? Number.parseFloat(fr[1]) : 1;
  });
  return weights.length > 0 ? weights : [1];
}

const AUTO_REPEAT = /repeat\(\s*auto-(?:fill|fit)\s*,\s*(.+)\)\s*$/;

/**
 * `count` equal flex weights, at least one.
 *
 * @param count - Number of columns.
 * @returns The weights.
 */
function equalColumns(count: number): number[] {
  return Array.from({ length: Math.max(1, Math.floor(count)) }, () => 1);
}

/**
 * Number of auto-fill columns of minimum `track` width that fit in `width`.
 *
 * @param track - The repeated track (`200px` or `minmax(200px, 1fr)`).
 * @param width - Available width, `undefined` before the first layout.
 * @param gap - Column gap in dp.
 * @returns The column count, `1` when it cannot be computed.
 */
function autoColumnCount(track: string, width: number | undefined, gap: number): number {
  const min = /^(?:minmax\(\s*)?(\d*\.?\d+)px/.exec(track.trim());
  if (!min || width === undefined || width <= 0) return 1;
  const size = Number.parseFloat(min[1]);
  if (size <= 0) return 1;
  return Math.floor((width + gap) / (size + gap));
}
