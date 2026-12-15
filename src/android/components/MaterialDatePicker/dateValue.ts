export type MaterialDatePickerMode = 'date' | 'time';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^(\d{2}):(\d{2})$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Parses a web-style field value into a local `Date`.
 *
 * `date` mode reads `YYYY-MM-DD` as local midnight, because the Compose picker
 * converts the initial instant with the device time zone; a UTC midnight
 * would show the previous day west of Greenwich. `time` mode reads `HH:mm`
 * on today's date.
 *
 * @param value - Field value, or `''` for empty.
 * @param mode - Picker mode.
 * @returns The local date, or `null` when the value is empty or malformed.
 */
export function parseDateValue(value: string, mode: MaterialDatePickerMode): Date | null {
  if (mode === 'time') {
    const match = TIME_PATTERN.exec(value);
    if (!match) {
      return null;
    }
    const today = new Date();
    today.setHours(Number(match[1]), Number(match[2]), 0, 0);
    return today;
  }
  const match = DATE_PATTERN.exec(value);
  if (!match) {
    return null;
  }
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/**
 * Formats the instant reported by the Compose picker back into the web value.
 *
 * The Material 3 date picker reports the selected day as UTC midnight, so
 * `date` mode reads the UTC fields; the time picker reports a local instant,
 * so `time` mode reads local hours and minutes.
 *
 * @param date - Instant from `onDateSelected`.
 * @param mode - Picker mode.
 * @returns `YYYY-MM-DD` or `HH:mm`.
 */
export function formatPickedDate(date: Date, mode: MaterialDatePickerMode): string {
  if (mode === 'time') {
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/**
 * Converts the web `min`/`max` bounds into the Compose `selectableDates` range.
 *
 * @param min - Lower bound `YYYY-MM-DD`.
 * @param max - Upper bound `YYYY-MM-DD`.
 * @returns The range, or `undefined` when neither bound parses.
 */
export function toSelectableDates(
  min?: string,
  max?: string
): { start?: Date; end?: Date } | undefined {
  const start = min ? parseDateValue(min, 'date') ?? undefined : undefined;
  const end = max ? parseDateValue(max, 'date') ?? undefined : undefined;
  return start || end ? { start, end } : undefined;
}
