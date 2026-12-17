/** First column of the week — `0` Sunday or `1` Monday. Same as the web SDK `WeekStart`. */
export type WeekStart = 0 | 1;

/** Cells in a month grid: six weeks of seven days. */
export const DAYS_IN_GRID = 42;

/**
 * Builds a `Date` at local midnight; out-of-range parts roll over like `Date`.
 *
 * @param year - Full year.
 * @param month - Zero-based month index.
 * @param day - Day of the month.
 * @returns The normalized date.
 */
export function makeDate(year: number, month: number, day: number): Date {
  return new Date(year, month, day);
}

/**
 * Strips the time so two dates compare by calendar day.
 *
 * @param date - Any date.
 * @returns A new date at local midnight.
 */
export function startOfDay(date: Date): Date {
  return makeDate(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * First day of the month `offset` months away from `date`.
 *
 * @param date - Any day of the base month.
 * @param offset - Months to move; negative goes back.
 * @returns Day 1 of the target month.
 */
export function addMonths(date: Date, offset: number): Date {
  return makeDate(date.getFullYear(), date.getMonth() + offset, 1);
}

/**
 * Whether two dates fall on the same calendar day.
 *
 * @param a - First date.
 * @param b - Second date.
 * @returns `true` when year, month and day match.
 */
export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Whether a day is outside the inclusive `[minDate, maxDate]` window.
 *
 * @param date - Candidate day.
 * @param minDate - Optional lower bound.
 * @param maxDate - Optional upper bound.
 * @returns `true` when the day is disabled.
 */
export function isOutOfRange(date: Date, minDate?: Date, maxDate?: Date): boolean {
  const day = startOfDay(date).getTime();
  if (minDate && day < startOfDay(minDate).getTime()) return true;
  if (maxDate && day > startOfDay(maxDate).getTime()) return true;
  return false;
}

/**
 * Clamps `date` to the inclusive `[minDate, maxDate]` bounds.
 *
 * @param date - Candidate date.
 * @param minDate - Optional lower bound.
 * @param maxDate - Optional upper bound.
 * @returns `date` if inside bounds, otherwise the nearest bound.
 */
export function clampDate(date: Date, minDate?: Date, maxDate?: Date): Date {
  let result = date;
  if (minDate && result.getTime() < minDate.getTime()) result = minDate;
  if (maxDate && result.getTime() > maxDate.getTime()) result = maxDate;
  return result;
}

/**
 * Whether a day lies strictly between `a` and `b`, in either order.
 *
 * @param date - Candidate day.
 * @param a - One end.
 * @param b - Other end.
 * @returns `true` for days after the earlier end and before the later one.
 */
export function isBetween(date: Date, a: Date, b: Date): boolean {
  const t = startOfDay(date).getTime();
  const lo = Math.min(startOfDay(a).getTime(), startOfDay(b).getTime());
  const hi = Math.max(startOfDay(a).getTime(), startOfDay(b).getTime());
  return t > lo && t < hi;
}

/**
 * The 42 days (6x7) covering a month, padded with days of the adjacent
 * months. Ported from the web SDK `buildGrid`: plain `Date` math, no library.
 *
 * @param month - Any day of the target month.
 * @param weekStartsOn - First column of the week.
 * @returns 42 dates, row by row.
 */
export function buildMonthGrid(month: Date, weekStartsOn: WeekStart): Date[] {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const leading = (makeDate(year, monthIndex, 1).getDay() - weekStartsOn + 7) % 7;
  return Array.from({ length: DAYS_IN_GRID }, (_, i) =>
    makeDate(year, monthIndex, 1 - leading + i)
  );
}
