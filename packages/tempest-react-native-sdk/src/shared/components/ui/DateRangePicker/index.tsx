import { useState } from 'react';
import { Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { capitalizeFirst, getCalendarNames } from '../internal/calendarNames';
import { addMonths, clampDate, isOutOfRange, makeDate } from '../internal/dates';
import { MonthGrid } from '../internal/MonthGrid';
import { MonthHeader } from '../internal/MonthHeader';
import { useAnnounceOnIos } from '../internal/useAnnounceOnIos';
import {
  type DateRangeChangeDetail,
  type DateRangePreset,
  PRESET_LABEL_KEYS,
  RELATIVE_RANGE_PRESETS,
  type RelativeRangePresetId,
  type ResolvedDateRange,
  resolveDateRangePreset,
} from './dateRangePresets';
import { DateRangePresets } from './DateRangePresets';
import { useDateRangeText } from './dateRangeText';
import { DateRangeTime } from './DateRangeTime';
import { type DateRange, nextRange, rangeDayState } from './rangeSelection';
import { createStyles } from './styles.module';
import type { DateRangePickerProps } from './types';

export { PRESET_LABEL_KEYS, RELATIVE_RANGE_PRESETS, resolveDateRangePreset };
export type {
  DateRange,
  DateRangeChangeDetail,
  DateRangePickerProps,
  DateRangePreset,
  RelativeRangePresetId,
  ResolvedDateRange,
};

function applyBoundTime(date: Date, edge: 'start' | 'end'): Date {
  const copy = new Date(date);
  if (edge === 'start') copy.setHours(0, 0, 0, 0);
  else copy.setHours(23, 59, 59, 999);
  return copy;
}

/**
 * Date-range picker with optional relative presets and time-of-day controls.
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
  presets,
  preset = null,
  withTime = false,
  style,
}: DateRangePickerProps) {
  const styles = useStyles(createStyles);
  const names = getCalendarNames(locale);
  const text = useDateRangeText(locale);
  const [visibleMonth, setVisibleMonth] = useState<Date>(() => {
    const base = defaultMonth ?? value.start ?? clampDate(new Date(), minDate, maxDate);
    return makeDate(base.getFullYear(), base.getMonth(), 1);
  });
  const [hovered, setHovered] = useState<Date | null>(null);
  const previewEnd = value.start && !value.end ? hovered : value.end;
  const visibleMonths = Array.from({ length: Math.max(1, numberOfMonths) }, (_, offset) =>
    addMonths(visibleMonth, offset),
  );
  const visibleTitles = visibleMonths.map((m) => capitalizeFirst(names.monthTitle(m)));
  useAnnounceOnIos(visibleTitles.join(', '));

  const selectDate = (date: Date): void => {
    if (isOutOfRange(date, minDate, maxDate)) return;
    const next = nextRange(value, date);
    if (!withTime) {
      onChange(next, { preset: null });
      return;
    }
    onChange(
      {
        start: next.start ? applyBoundTime(next.start, 'start') : null,
        end: next.end ? applyBoundTime(next.end, 'end') : null,
      },
      { preset: null },
    );
  };

  const selectPreset = (item: DateRangePreset): void => {
    const computed = item.range(new Date());
    setVisibleMonth(makeDate(computed.end.getFullYear(), computed.end.getMonth(), 1));
    onChange(computed, { preset: item.id });
  };

  return (
    <View style={[styles.root, style]}>
      {presets && presets.length > 0 ? (
        <DateRangePresets presets={presets} activeId={preset} text={text} onSelect={selectPreset} />
      ) : null}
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
      {withTime ? (
        <View style={styles.times}>
          <DateRangeTime
            label={text.t('tempest.dateRange.start')}
            date={value.start}
            text={text}
            onChange={(start) => onChange({ start, end: value.end }, { preset: null })}
          />
          <DateRangeTime
            label={text.t('tempest.dateRange.end')}
            date={value.end}
            text={text}
            onChange={(end) => onChange({ start: value.start, end }, { preset: null })}
          />
        </View>
      ) : null}
    </View>
  );
}
