import type { DayState } from '../internal/MonthGrid';
import { isBetween, isSameDay, startOfDay } from '../internal/dates';

/** A selected range. Either bound may be `null` while picking. Same as the web SDK `DateRange`. */
export type DateRange = {
  start: Date | null;
  end: Date | null;
};

/**
 * Next range after picking a day, ported from the web SDK: the first pick
 * sets `start` (clearing `end`), the second sets `end` (swapping when it is
 * earlier than `start`), and a third pick starts over.
 *
 * @param range - Current range.
 * @param date - Picked day.
 * @returns The new range.
 */
export function nextRange(range: DateRange, date: Date): DateRange {
  const { start, end } = range;
  if (!start || end) return { start: date, end: null };
  if (startOfDay(date).getTime() < startOfDay(start).getTime())
    return { start: date, end: start };
  return { start, end: date };
}

/**
 * Visual state of a day against a range whose end may be a hover preview.
 *
 * @param date - The day.
 * @param start - Committed start.
 * @param end - Committed end, or the previewed one while picking.
 * @returns Selected/in-range/edge flags.
 */
export function rangeDayState(
  date: Date,
  start: Date | null,
  end: Date | null
): DayState {
  const isStart = start ? isSameDay(date, start) : false;
  const isEnd = end ? isSameDay(date, end) : false;
  const both = Boolean(start && end);
  return {
    selected: isStart || isEnd,
    inRange: start && end ? isBetween(date, start, end) : false,
    isStart: both && isStart,
    isEnd: both && isEnd,
  };
}
