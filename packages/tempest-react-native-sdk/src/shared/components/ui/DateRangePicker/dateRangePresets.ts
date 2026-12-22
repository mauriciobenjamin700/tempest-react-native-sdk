import type { TempestMessageKey } from '../../../../services/i18n/tempestMessages';

/** A range a preset computes: both ends always set. */
export type ResolvedDateRange = {
  start: Date;
  end: Date;
};

/**
 * A shortcut button of `DateRangePicker` ("last 24 hours").
 *
 * The preset stores a **function**, not dates: the range is computed when the
 * user taps it (and again when the app restores the id from the URL/state), so
 * a screen left open does not keep filtering by the instant it was loaded.
 */
export type DateRangePreset = {
  /** Stable id returned in `onChange`'s second argument. */
  id: string;
  /**
   * Button text. Optional for the ids of {@link RELATIVE_RANGE_PRESETS}
   * (`1h`, `24h`, `7d`, `30d`), whose labels come from `TEMPEST_MESSAGES`.
   */
  label?: string;
  /** Compute the range relative to `now`. */
  range: (now: Date) => ResolvedDateRange;
};

/** Detail passed as the second argument of `DateRangePicker`'s `onChange`. */
export type DateRangeChangeDetail = {
  /**
   * The id of the preset that produced the range, or `null` when the user
   * picked days or edited a time.
   */
  preset: string | null;
};

/** The ids of {@link RELATIVE_RANGE_PRESETS}. */
export type RelativeRangePresetId = '1h' | '24h' | '7d' | '30d';

const HOUR_MS = 3_600_000;

function lastHours(hours: number): (now: Date) => ResolvedDateRange {
  return (now) => ({
    start: new Date(now.getTime() - hours * HOUR_MS),
    end: new Date(now),
  });
}

function lastDays(days: number): (now: Date) => ResolvedDateRange {
  return (now) => ({
    start: new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - days,
      now.getHours(),
      now.getMinutes(),
      now.getSeconds(),
      now.getMilliseconds(),
    ),
    end: new Date(now),
  });
}

/**
 * Relative ranges for monitoring and log screens: last hour, 24 hours, 7 days
 * and 30 days. Hour presets subtract a real duration in milliseconds; day
 * presets subtract calendar days in the local time zone so both behave
 * accurately across daylight-saving transitions.
 */
export const RELATIVE_RANGE_PRESETS: readonly DateRangePreset[] = [
  { id: '1h', range: lastHours(1) },
  { id: '24h', range: lastHours(24) },
  { id: '7d', range: lastDays(7) },
  { id: '30d', range: lastDays(30) },
];

/** The i18n key of each built-in preset's label. */
export const PRESET_LABEL_KEYS: Readonly<
  Record<RelativeRangePresetId, Extract<TempestMessageKey, `tempest.dateRange.${string}`>>
> = {
  '1h': 'tempest.dateRange.lastHour',
  '24h': 'tempest.dateRange.last24Hours',
  '7d': 'tempest.dateRange.last7Days',
  '30d': 'tempest.dateRange.last30Days',
};

/**
 * Recompute the range of a preset id. Unknown, empty or missing ids return
 * `null` so a stale saved id falls back safely instead of throwing.
 *
 * @param presets - Presets offered by the picker.
 * @param id - Serialized preset id.
 * @param now - Reference instant. Defaults to `new Date()`.
 * @returns The computed range, or `null` when no preset matches `id`.
 */
export function resolveDateRangePreset(
  presets: readonly DateRangePreset[],
  id: string | null | undefined,
  now: Date = new Date(),
): ResolvedDateRange | null {
  if (!id) return null;
  const preset = presets.find((candidate) => candidate.id === id);
  return preset ? preset.range(now) : null;
}
