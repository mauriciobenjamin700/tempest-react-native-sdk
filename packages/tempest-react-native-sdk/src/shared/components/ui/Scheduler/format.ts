/** Formats a date for a label. */
export type DateLabel = (date: Date) => string;

/**
 * Builds a date formatter, falling back to a fixed `HH:MM` / `dd` rendering
 * when the engine lacks `Intl.DateTimeFormat` or rejects the locale, so the
 * grid never crashes over a label.
 *
 * @param locale - BCP 47 locale.
 * @param options - `Intl.DateTimeFormat` options.
 * @param fallback - Used when `Intl` is unavailable.
 * @returns The formatter.
 */
export function dateLabel(locale: string, options: Intl.DateTimeFormatOptions, fallback: DateLabel): DateLabel {
  try {
    const format = new Intl.DateTimeFormat(locale, options);
    return (date) => format.format(date);
  } catch {
    return fallback;
  }
}

/** `HH:MM`, zero padded. */
export function plainTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/**
 * Snap a tap's vertical position within a day column to an instant.
 *
 * @param day - The column's day.
 * @param fraction - Position from the top, `0`–`1`.
 * @param window - Visible minutes.
 * @param snapMinutes - Granularity.
 * @returns The snapped, clamped instant.
 */
export function slotAt(
  day: Date,
  fraction: number,
  window: { startMinute: number; endMinute: number },
  snapMinutes: number
): Date {
  const raw = window.startMinute + fraction * (window.endMinute - window.startMinute);
  const step = snapMinutes > 0 ? snapMinutes : 1;
  const snapped = Math.round(raw / step) * step;
  const clamped = Math.max(window.startMinute, Math.min(window.endMinute, snapped));
  const result = new Date(day);
  result.setHours(0, clamped, 0, 0);
  return result;
}
