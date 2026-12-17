/** AM/PM half of a 12h clock. */
export type Period = 'AM' | 'PM';

/** A parsed 24h time; both parts are `null` when the value is empty or invalid. */
export type ParsedTime = {
  hour24: number | null;
  minute: number | null;
};

/**
 * Pads a number to two digits.
 *
 * @param value - 0–99.
 * @returns `"07"`, `"30"`.
 */
export function pad2(value: number): string {
  return value.toString().padStart(2, '0');
}

/**
 * Parses a 24h `"HH:MM"` string, ported from the web SDK `parseValue`.
 *
 * @param value - Time string, possibly empty.
 * @returns Hour and minute, or nulls when empty/invalid.
 */
export function parseTime(value: string): ParsedTime {
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(value.trim());
  if (!match) return { hour24: null, minute: null };
  const hour24 = Number(match[1]);
  const minute = Number(match[2]);
  if (hour24 > 23 || minute > 59) return { hour24: null, minute: null };
  return { hour24, minute };
}

/**
 * 24h hour to its 12h display hour.
 *
 * @param hour24 - 0–23.
 * @returns 1–12.
 */
export function to12Hour(hour24: number): number {
  const mod = hour24 % 12;
  return mod === 0 ? 12 : mod;
}

/**
 * 12h display hour plus period to a 24h hour.
 *
 * @param hour12 - 1–12.
 * @param period - AM or PM.
 * @returns 0–23.
 */
export function to24Hour(hour12: number, period: Period): number {
  const base = hour12 % 12;
  return period === 'PM' ? base + 12 : base;
}

/**
 * Minute cells for a step; non-positive steps fall back to 1.
 *
 * @param step - Minute granularity.
 * @returns `[0, step, 2*step, …]` below 60.
 */
export function minuteCells(step: number): number[] {
  const safe = step > 0 ? step : 1;
  const cells: number[] = [];
  for (let current = 0; current < 60; current += safe) cells.push(current);
  return cells;
}
