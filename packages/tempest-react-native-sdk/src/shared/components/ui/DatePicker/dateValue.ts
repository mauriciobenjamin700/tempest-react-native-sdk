import { pad2 } from '../TimePicker/time';

/** Value format of a `DatePicker`, the same as the HTML input types it mirrors. */
export type DatePickerMode = 'date' | 'datetime-local' | 'time' | 'month';

/**
 * Parses the date part of an input value (`YYYY-MM-DD`, `YYYY-MM` or
 * `YYYY-MM-DDTHH:MM`) into a local date. Rejects impossible days such as
 * `2026-02-30` instead of rolling them over.
 *
 * @param value - Input value.
 * @returns The local date at midnight, or `null`.
 */
export function parseIsoDate(value: string | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(value ?? '');
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = match[3] ? Number(match[3]) : 1;
  const date = new Date(year, month, day);
  return date.getMonth() === month && date.getDate() === day ? date : null;
}

/**
 * Time part of a `time` (`HH:MM`) or `datetime-local` (`…THH:MM`) value.
 *
 * @param value - Input value.
 * @returns `"HH:MM"`, or `""` when absent.
 */
export function timePart(value: string): string {
  const match = /(?:^|T)(\d{2}:\d{2})/.exec(value);
  return match ? match[1] : '';
}

/**
 * Formats a date as `YYYY-MM-DD`.
 *
 * @param date - Local date.
 * @returns The ISO date string.
 */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Formats a year and zero-based month as `YYYY-MM`.
 *
 * @param year - Full year.
 * @param month - Zero-based month.
 * @returns The ISO month string.
 */
export function toIsoMonth(year: number, month: number): string {
  return `${year}-${pad2(month + 1)}`;
}

/**
 * Human text of a value in the field, in the locale's own order
 * (`06/12/2026` in PT-BR, `12/6/2026` in English) through `Intl`, falling
 * back to the raw value when `Intl` is unavailable.
 *
 * @param value - Input value.
 * @param mode - Value format.
 * @param locale - BCP 47 tag.
 * @returns The display text, or `""` for an empty/invalid value.
 */
export function displayValue(
  value: string,
  mode: DatePickerMode,
  locale: string
): string {
  if (mode === 'time') return timePart(value);
  const date = parseIsoDate(value);
  if (!date) return '';
  const options: Intl.DateTimeFormatOptions =
    mode === 'month'
      ? { month: 'long', year: 'numeric' }
      : { day: '2-digit', month: '2-digit', year: 'numeric' };
  let text: string;
  try {
    text = new Intl.DateTimeFormat(locale, options).format(date);
  } catch {
    text =
      mode === 'month'
        ? toIsoMonth(date.getFullYear(), date.getMonth())
        : toIsoDate(date);
  }
  return mode === 'datetime-local' ? `${text} ${timePart(value)}`.trim() : text;
}
