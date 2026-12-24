import type { StyleProp, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';

import type { WeekStart } from '../internal/dates';
import type { DateRangeChangeDetail, DateRangePreset } from './dateRangePresets';
import type { DateRange } from './rangeSelection';

/** Props of {@link DateRangePicker}. Mirrors the web SDK `DateRangePickerProps`. */
export type DateRangePickerProps = {
  /** Controlled selected range. */
  value: DateRange;
  /** Called with the new range and `{ preset }` (`null` for manual selection or time edits). */
  onChange: (range: DateRange, detail: DateRangeChangeDetail) => void;
  /** How many month grids to show. Default `2`. */
  numberOfMonths?: number;
  /** Initial visible month. Defaults to the range start or today. */
  defaultMonth?: Date;
  minDate?: Date;
  maxDate?: Date;
  /** First column of the week — `0` Sunday (default) or `1` Monday. */
  weekStartsOn?: WeekStart;
  /**
   * Language of the day/month names, presets (`tempest.dateRange.*`), hour
   * labels and month buttons (`tempest.calendar.*`). Default: the
   * `I18nProvider` locale, else `'pt-BR'`.
   */
  locale?: TempestLocale;
  /** Shortcut buttons rendered above the calendar, computed at press time. */
  presets?: readonly DateRangePreset[];
  /** Currently active preset id (for highlighting from URL/state). */
  preset?: string | null;
  /** Show hour and minute pickers for start and end. */
  withTime?: boolean;
  style?: StyleProp<ViewStyle>;
};
