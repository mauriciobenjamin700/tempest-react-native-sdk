/**
 * Column count for a width, from a breakpoint map. Ported from the web SDK
 * `columnsFor`.
 *
 * The map is read as "from this width up", so `{ 0: 1, 640: 2, 1024: 3 }`
 * means one column on a phone and three on a tablet in landscape. Keys are
 * sorted rather than trusted in insertion order.
 *
 * @param width - Container width in dp.
 * @param columns - Breakpoint → column count, or a fixed number.
 * @returns At least 1, always.
 */
export function columnsFor(width: number, columns: number | Record<number, number>): number {
  if (typeof columns === 'number') {
    return Math.max(1, Math.floor(columns));
  }
  const steps = Object.keys(columns)
    .map(Number)
    .filter((key) => Number.isFinite(key))
    .sort((a, b) => a - b);
  let count = 1;
  for (const step of steps) {
    if (width >= step) {
      count = columns[step];
    }
  }
  return Math.max(1, Math.floor(count));
}

/**
 * Deals items into columns, shortest column first. Ported from the web SDK
 * `distribute`.
 *
 * Round-robin produces ragged columns as soon as heights differ; feeding the
 * shortest column keeps the bottom edge even. Reading order goes down a
 * column, so this is a layout for independent cards.
 *
 * @param heights - Estimated or measured height per item, in the items' order.
 * @param columnCount - How many columns to fill.
 * @returns Item indexes per column.
 */
export function distribute(heights: readonly number[], columnCount: number): number[][] {
  const count = Math.max(1, Math.floor(columnCount));
  const columns: number[][] = Array.from({ length: count }, () => []);
  const totals = new Array<number>(count).fill(0);
  heights.forEach((height, index) => {
    let target = 0;
    for (let column = 1; column < count; column += 1) {
      if (totals[column] < totals[target]) {
        target = column;
      }
    }
    columns[target].push(index);
    totals[target] += Math.max(1, height ?? 1);
  });
  return columns;
}
