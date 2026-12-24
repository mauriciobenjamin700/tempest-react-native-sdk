import type { DATE_RANGE_MESSAGES } from '../../../../services/i18n/messages/dateRange';
import type { TempestText } from '../../../../services/i18n/useTempestText';

/** The `tempest.dateRange.*` keys `DateRangePicker` reads. */
export type DateRangeTextKey = keyof (typeof DATE_RANGE_MESSAGES)['pt-BR'];

/** Resolved sentences and locale of `DateRangePicker`, from `useTempestText`. */
export type DateRangeText = TempestText<DateRangeTextKey>;
