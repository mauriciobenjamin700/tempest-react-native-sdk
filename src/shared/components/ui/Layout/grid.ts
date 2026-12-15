/**
 * Column weights of a `Grid`, React Native having no CSS grid.
 *
 * A number gives that many equal columns, as `repeat(n, minmax(0, 1fr))` on
 * the web. A template string is read track by track: `Nfr` keeps its weight
 * (`"1fr 2fr"` → `[1, 2]`), `repeat(n, X)` expands to `n` tracks, and any
 * other track (`200px`, `auto`, `minmax(...)`) becomes a `1fr` column, since
 * fixed and content-sized tracks cannot be laid out with flex alone.
 *
 * @param columns - The `columns` prop after responsive resolution.
 * @returns One flex weight per column, at least one.
 */
export function columnWeights(columns: number | string | undefined): number[] {
  if (columns === undefined) return [1, 1];
  if (typeof columns === 'number') {
    return Array.from({ length: Math.max(1, Math.floor(columns)) }, () => 1);
  }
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
