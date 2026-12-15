/**
 * What the iOS {@link DatePicker} picks. Mirrors the web SDK `mode` minus
 * `month`: SwiftUI's `DatePicker` has no month-only component.
 */
export type DatePickerMode = 'date' | 'datetime-local' | 'time';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;
const TIME_PATTERN = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Parses the web SDK string value (the format of `<input type={mode}>`) into a
 * local-time `Date`, the type SwiftUI's picker binds to.
 *
 * `time` values land on today's date, since only the clock part is meaningful.
 *
 * @param value - `YYYY-MM-DD`, `YYYY-MM-DDTHH:mm` or `HH:mm`, by `mode`.
 * @param mode - Which format `value` uses.
 * @returns The date, or `undefined` for an empty or malformed value.
 */
export function parseDateValue(value: string | undefined, mode: DatePickerMode): Date | undefined {
  if (!value) {
    return undefined;
  }
  if (mode === 'date') {
    const m = DATE_PATTERN.exec(value);
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : undefined;
  }
  if (mode === 'datetime-local') {
    const m = DATETIME_PATTERN.exec(value);
    return m
      ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] ?? 0))
      : undefined;
  }
  const m = TIME_PATTERN.exec(value);
  if (!m) {
    return undefined;
  }
  const today = new Date();
  today.setHours(Number(m[1]), Number(m[2]), Number(m[3] ?? 0), 0);
  return today;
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
