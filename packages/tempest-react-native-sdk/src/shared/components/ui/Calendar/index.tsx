import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { getCalendarNames } from '../internal/calendarNames';
import {
  addMonths,
  clampDate,
  isOutOfRange,
  isSameDay,
  makeDate,
  type WeekStart,
} from '../internal/dates';
import { MonthGrid } from '../internal/MonthGrid';
import { MonthHeader } from '../internal/MonthHeader';
import { useControllableState } from '../internal/useControllableState';
import { createStyles } from './styles.module';

export type { WeekStart };

/**
 * Props of {@link Calendar}. Mirrors the web SDK `CalendarProps`.
 *
 * Platform divergences: HTML attributes become `style`. `locale` defaults to
 * `'pt-BR'` (the web default with no `I18nProvider`; the native SDK has none).
 * Day and month names use `Intl.DateTimeFormat`, available on Hermes, with a
 * PT-BR/English table as fallback.
 */
export type CalendarProps = {
  /**
   * Controlled selected date. `null` keeps the calendar controlled with no
   * selection (native extension; the web type is `Date | undefined`), so a
   * parent that clears its value also clears the highlighted day.
   */
  value?: Date | null;
  /** Initial selected date for the uncontrolled case. */
  defaultValue?: Date;
  /** Called with the newly selected date. */
  onChange?: (date: Date) => void;
  /** Controlled visible month (any day within it). */
  month?: Date;
  /** Called when the visible month changes (prev/next). */
  onMonthChange?: (month: Date) => void;
  /** Earliest selectable date (inclusive). */
  minDate?: Date;
  /** Latest selectable date (inclusive). */
  maxDate?: Date;
  /** First column of the week — `0` Sunday (default) or `1` Monday. */
  weekStartsOn?: WeekStart;
  /** BCP 47 locale of the day/month names and the navigation labels. Default `'pt-BR'`. */
  locale?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Standalone month-grid date picker: a header with the month/year and
 * prev/next buttons, a weekday row and a 6x7 grid of days. Selection and the
 * visible month can each be controlled or uncontrolled. Plain `Date` math, no
 * date library. On web, arrow keys move focus by day/week and Enter/Space
 * select.
 *
 * @example
 * <Calendar value={date} onChange={setDate} minDate={new Date()} weekStartsOn={1} />
 */
export function Calendar({
  value,
  defaultValue,
  onChange,
  month,
  onMonthChange,
  minDate,
  maxDate,
  weekStartsOn = 0,
  locale,
  style,
}: CalendarProps) {
  const styles = useStyles(createStyles);
  const names = getCalendarNames(locale);
  const [selected, setSelected] = useControllableState<Date | null | undefined>(
    value,
    defaultValue,
    (date) => {
      if (date) onChange?.(date);
    }
  );
  const initialMonth =
    month ?? value ?? defaultValue ?? clampDate(new Date(), minDate, maxDate);
  const [visible, setVisible] = useControllableState(
    month,
    makeDate(initialMonth.getFullYear(), initialMonth.getMonth(), 1),
    onMonthChange
  );
  const visibleMonth = addMonths(visible, 0);

  const selectDate = (date: Date): void => {
    if (isOutOfRange(date, minDate, maxDate)) return;
    setSelected(date);
  };

  return (
    <View style={[styles.root, style]}>
      <MonthHeader
        title={names.monthTitle(visibleMonth)}
        previousLabel={names.previous}
        nextLabel={names.next}
        onPrevious={() => setVisible(addMonths(visibleMonth, -1))}
        onNext={() => setVisible(addMonths(visibleMonth, 1))}
      />
      <MonthGrid
        month={visibleMonth}
        weekStartsOn={weekStartsOn}
        names={names}
        dayState={(date) => ({
          selected: selected ? isSameDay(date, selected) : false,
        })}
        isDisabled={(date) => isOutOfRange(date, minDate, maxDate)}
        onSelect={selectDate}
      />
    </View>
  );
}
