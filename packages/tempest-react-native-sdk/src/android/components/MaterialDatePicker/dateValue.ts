export type MaterialDatePickerMode = 'date' | 'time';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Parses a web-style field value into a local `Date`.
 *
 * `date` mode reads `YYYY-MM-DD` as local midnight, which is what the Kotlin
 * side expects for `selectableDates` (it converts each bound from the local
 * day to the UTC day). It is not the right instant for `initialDate`: use
 * {@link toPickerInitialDate} for that. `time` mode reads `HH:mm` or
 * `HH:mm:ss` on today's date. Impossible calendar dates (such as `2026-02-31`)
 * and out-of-range times (`24:00`) return `null`.
 *
 * @param value - Field value, or `''` for empty.
 * @param mode - Picker mode.
 * @returns The local date, or `null` when the value is empty, malformed, or out of range.
 */
export function parseDateValue(value: string, mode: MaterialDatePickerMode): Date | null {
  if (mode === 'time') {
    const match = TIME_PATTERN.exec(value);
    if (!match) {
      return null;
    }
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    const seconds = match[3] ? Number(match[3]) : 0;
    if (hours > 23 || minutes > 59 || seconds > 59) {
      return null;
    }
    const today = new Date();
    today.setHours(hours, minutes, seconds, 0);
    return today;
  }
  const match = DATE_PATTERN.exec(value);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/**
 * Normalizes a field value to the format emitted by the picker.
 *
 * In `time` mode, valid `HH:mm:ss` inputs are truncated to `HH:mm` so mount
 * echoes from the native picker match the controlled value. Other modes and
 * invalid values are returned unchanged.
 *
 * @param value - Controlled field value.
 * @param mode - Picker mode.
 * @returns Normalized value for comparison with native picks.
 */
export function normalizeFieldValue(value: string, mode: MaterialDatePickerMode): string {
  if (mode === 'time') {
    const parsed = parseDateValue(value, 'time');
    if (parsed) {
      return `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
    }
  }
  return value;
}

/**
 * Converts a field value into the `initialDate` ISO string of the Compose
 * picker.
 *
 * `date` mode sends UTC midnight: the Kotlin side hands `initialDate`
 * straight to Material 3's `DatePickerState`, which reads it as a UTC day.
 * Local midnight would land on the previous UTC day east of Greenwich (e.g.
 * `2026-03-04T00:00+02:00` is `2026-03-03T22:00Z`) and the picker would open,
 * and report, one day early. `time` mode sends the local instant of `HH:mm`
 * today, because the time picker reads hours and minutes in the device zone.
 *
 * @param value - Field value, or `''` for empty.
 * @param mode - Picker mode.
 * @returns The ISO string, or `null` when the value is empty or malformed.
 */
export function toPickerInitialDate(value: string, mode: MaterialDatePickerMode): string | null {
  const local = parseDateValue(value, mode);
  if (!local) {
    return null;
  }
  if (mode === 'time') {
    return local.toISOString();
  }
  return new Date(Date.UTC(local.getFullYear(), local.getMonth(), local.getDate())).toISOString();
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
  const start = min ? (parseDateValue(min, 'date') ?? undefined) : undefined;
  const end = max ? (parseDateValue(max, 'date') ?? undefined) : undefined;
  return start || end ? { start, end } : undefined;
}

/**
 * Value the empty-state button of `MaterialDatePicker` fills the field with:
 * today's local day in `date` mode, clamped into `min`/`max`, or the current
 * local `HH:mm` in `time` mode.
 *
 * Opening the picker on a value (instead of mounting it empty) is what lets
 * the user keep "today" or "now": `@expo/ui` falls back to "now" for a `null`
 * `initialDate`, and Material 3 does not report a tap on the day that is
 * already selected.
 *
 * @param mode - Picker mode.
 * @param min - Lower bound `YYYY-MM-DD` (`date` mode).
 * @param max - Upper bound `YYYY-MM-DD` (`date` mode).
 * @param now - Current instant. Defaults to `new Date()`.
 * @returns `YYYY-MM-DD` or `HH:mm`.
 */
export function defaultPickValue(
  mode: MaterialDatePickerMode,
  min?: string,
  max?: string,
  now: Date = new Date()
): string {
  if (mode === 'time') {
    return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  if (min && parseDateValue(min, 'date') && today < min) {
    return min;
  }
  if (max && parseDateValue(max, 'date') && today > max) {
    return max;
  }
  return today;
}
