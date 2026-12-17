import { useState } from 'react';
import { type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { capitalizeFirst, getCalendarNames } from '../internal/calendarNames';
import {
  addMonths,
  clampDate,
  isOutOfRange,
  makeDate,
  type WeekStart,
} from '../internal/dates';
import { MonthGrid } from '../internal/MonthGrid';
import { MonthHeader } from '../internal/MonthHeader';
import { useAnnounceOnIos } from '../internal/useAnnounceOnIos';
import { type DateRange, nextRange, rangeDayState } from './rangeSelection';
import { createStyles } from './styles.module';

export type { DateRange };

/**
 * Props of {@link DateRangePicker}. Mirrors the web SDK `DateRangePickerProps`.
 *
 * Platform divergences: HTML attributes become `style`; `locale` defaults to
 * `'pt-BR'`. The hover preview of the range end only exists where there is a
 * pointer (web, iPad/Android with mouse); on touch the range shows once the
 * end is picked. Month grids wrap below each other when the screen is too
 * narrow for `numberOfMonths` side by side.
 */
export type DateRangePickerProps = {
  /** Controlled selected range. */
  value: DateRange;
  /** Called with the new range as the user picks start then end. */
  onChange: (range: DateRange) => void;
  /** How many month grids to show. Default `2`. */
  numberOfMonths?: number;
  /** Initial visible month. Defaults to the range start or today. */
  defaultMonth?: Date;
  minDate?: Date;
  maxDate?: Date;
  /** First column of the week — `0` Sunday (default) or `1` Monday. */
  weekStartsOn?: WeekStart;
  /** BCP 47 locale of the day/month names and the navigation labels. Default `'pt-BR'`. */
  locale?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Date-range picker: pick a start day, then an end day, across one or more
 * month grids. Pure `Date` math. For a single date, use `Calendar`.
 *
 * @example
 * <DateRangePicker value={range} onChange={setRange} numberOfMonths={1} />
 */
export function DateRangePicker({
  value,
  onChange,
  numberOfMonths = 2,
  defaultMonth,
  minDate,
  maxDate,
  weekStartsOn = 0,
  locale,
  style,
}: DateRangePickerProps) {
  const styles = useStyles(createStyles);
  const names = getCalendarNames(locale);
  const [visibleMonth, setVisibleMonth] = useState<Date>(() => {
    const base = defaultMonth ?? value.start ?? clampDate(new Date(), minDate, maxDate);
    return makeDate(base.getFullYear(), base.getMonth(), 1);
  });
  const [hovered, setHovered] = useState<Date | null>(null);
  const previewEnd = value.start && !value.end ? hovered : value.end;
  const visibleMonths = Array.from({ length: Math.max(1, numberOfMonths) }, (_, offset) =>
    addMonths(visibleMonth, offset)
  );
  const visibleTitles = visibleMonths.map((m) => capitalizeFirst(names.monthTitle(m)));
  useAnnounceOnIos(visibleTitles.join(', '));

  const selectDate = (date: Date): void => {
    if (isOutOfRange(date, minDate, maxDate)) return;
    onChange(nextRange(value, date));
  };

  return (
    <View style={[styles.root, style]}>
      <MonthHeader
        previousLabel={names.previous}
        nextLabel={names.next}
        onPrevious={() => setVisibleMonth((current) => addMonths(current, -1))}
        onNext={() => setVisibleMonth((current) => addMonths(current, 1))}
      />
      <View style={styles.months} onPointerLeave={() => setHovered(null)}>
        {visibleMonths.map((month, offset) => (
          <View key={offset} style={styles.month}>
            <Text accessibilityLiveRegion="polite" style={styles.title}>
              {visibleTitles[offset]}
            </Text>
            <MonthGrid
              month={month}
              weekStartsOn={weekStartsOn}
              names={names}
              dayState={(date) => rangeDayState(date, value.start, previewEnd)}
              isDisabled={(date) => isOutOfRange(date, minDate, maxDate)}
              onSelect={selectDate}
              onHover={setHovered}
            />
          </View>
        ))}
      </View>
    </View>
  );
}
