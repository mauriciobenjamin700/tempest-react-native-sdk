/**
 * What the iOS {@link DatePicker} picks. Mirrors the web SDK `mode` minus
 * `month`: SwiftUI's `DatePicker` has no month-only component.
 */
export type DatePickerMode = 'date' | 'datetime-local' | 'time';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;
const TIME_PATTERN = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;

/**
 * Parsed SwiftUI date picker bounds, omitting unset ends.
 */
export type DateRange = {
  start?: Date;
  end?: Date;
};

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function isClockTime(hour: number, minute: number, second: number): boolean {
  return hour <= 23 && minute <= 59 && second <= 59;
}

/**
 * Builds a local `Date`, rejecting fields `Date` would roll over. The clock is
 * checked by range instead of read back from the result, because daylight
 * saving time skips midnight on some days and those days are still valid.
 */
function buildValidatedDate(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0
): Date | undefined {
  const date = new Date(year, month, day, hour, minute, second);
  const sameDay =
    date.getFullYear() === year && date.getMonth() === month && date.getDate() === day;
  return sameDay && isClockTime(hour, minute, second) ? date : undefined;
}

/**
 * Parses the web SDK string value (the format of `<input type={mode}>`) into a
 * local-time `Date`, the type SwiftUI's picker binds to.
 *
 * `time` values land on today's date, since only the clock part is meaningful.
 *
 * @param value - `YYYY-MM-DD`, `YYYY-MM-DDTHH:mm` or `HH:mm`, by `mode`.
 * @param mode - Which format `value` uses.
 * @returns The date, or `undefined` for an empty, malformed or out-of-range value.
 */
export function parseDateValue(value: string | undefined, mode: DatePickerMode): Date | undefined {
  if (!value) {
    return undefined;
  }
  if (mode === 'date') {
    const m = DATE_PATTERN.exec(value);
    return m ? buildValidatedDate(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : undefined;
  }
  if (mode === 'datetime-local') {
    const m = DATETIME_PATTERN.exec(value);
    return m
      ? buildValidatedDate(
          Number(m[1]),
          Number(m[2]) - 1,
          Number(m[3]),
          Number(m[4]),
          Number(m[5]),
          Number(m[6] ?? 0)
        )
      : undefined;
  }
  const m = TIME_PATTERN.exec(value);
  if (!m) {
    return undefined;
  }
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  const second = Number(m[3] ?? 0);
  if (!isClockTime(hour, minute, second)) {
    return undefined;
  }
  const today = new Date();
  today.setHours(hour, minute, second, 0);
  return today;
}

/**
 * Builds SwiftUI picker bounds from `min` and `max`. Both bounds are dropped
 * when `min` is after `max` because SwiftUI crashes on a reversed `ClosedRange`.
 *
 * @param min - Lower bound string in `mode` format.
 * @param max - Upper bound string in `mode` format.
 * @param mode - Which format `min` and `max` use.
 * @returns An object with `start` and/or `end` when valid, or `{}`.
 */
export function resolveDateRange(
  min: string | undefined,
  max: string | undefined,
  mode: DatePickerMode
): DateRange {
  const start = parseDateValue(min, mode);
  const end = parseDateValue(max, mode);
  if (start && end && start.getTime() > end.getTime()) {
    return {};
  }
  const range: DateRange = {};
  if (start) {
    range.start = start;
  }
  if (end) {
    range.end = end;
  }
  return range;
}

/**
 * Computes a stable fallback `selection` for SwiftUI when `value` is empty,
 * normalized to `mode` precision and clamped inside `range`.
 *
 * @param now - Reference timestamp fixed on mount.
 * @param range - Validated picker bounds.
 * @param mode - Which format precision to keep.
 * @returns Normalized `Date` within `range`.
 */
export function resolveEmptySelection(now: Date, range: DateRange, mode: DatePickerMode): Date {
  const normalized = parseDateValue(formatDateValue(now, mode), mode) ?? now;
  if (range.start && normalized.getTime() < range.start.getTime()) {
    return range.start;
  }
  if (range.end && normalized.getTime() > range.end.getTime()) {
    return range.end;
  }
  return normalized;
}

/**
 * Formats a picked `Date` back into the web SDK string value, in local time.
 *
 * @param date - The date SwiftUI reported.
 * @param mode - Which format to produce.
 * @returns `YYYY-MM-DD`, `YYYY-MM-DDTHH:mm` or `HH:mm`.
 */
export function formatDateValue(date: Date, mode: DatePickerMode): string {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  if (mode === 'date') {
    return day;
  }
  return mode === 'time' ? time : `${day}T${time}`;
}
