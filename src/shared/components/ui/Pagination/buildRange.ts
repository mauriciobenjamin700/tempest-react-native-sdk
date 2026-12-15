/** An entry of the pager row: a page number or a gap. */
export type PageEntry = number | '...';

/**
 * Pages shown by `Pagination`, ported verbatim from the web SDK: the first
 * and last pages, `siblings` pages around the current one, and `'...'` gaps.
 *
 * @param page - Current page (1-based).
 * @param totalPages - Number of pages.
 * @param siblings - Pages kept around the current one.
 * @returns About `siblings + 4` entries.
 */
export function buildRange(
  page: number,
  totalPages: number,
  siblings: number
): PageEntry[] {
  const totalSlots = siblings + 4;
  if (totalPages <= totalSlots) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const start = Math.max(2, page - Math.floor(siblings / 2));
  const end = Math.min(totalPages - 1, start + siblings - 1);
  const range: PageEntry[] = [1];
  if (start > 2) range.push('...');
  for (let i = start; i <= end; i += 1) range.push(i);
  if (end < totalPages - 1) range.push('...');
  range.push(totalPages);
  return range;
}

/**
 * Page sizes offered by the size control: the options plus the current
 * `pageSize` merged in ascending order when it is not one of them, so the
 * control never shows a size that does not match the rows on screen.
 *
 * @param pageSize - Current page size, when known.
 * @param options - Sizes offered by the app.
 * @returns The sizes to render.
 */
export function mergePageSizes(
  pageSize: number | undefined,
  options: number[]
): number[] {
  return pageSize === undefined || options.includes(pageSize)
    ? options
    : [...options, pageSize].sort((a, b) => a - b);
}
