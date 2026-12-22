import { useState } from 'react';
import { Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { capitalizeFirst, getCalendarNames } from '../internal/calendarNames';
import { addMonths, clampDate, isOutOfRange, makeDate, startOfDay } from '../internal/dates';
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
import { type DateRange, rangeDayState } from './rangeSelection';
import { createStyles } from './styles.module';
import type { DateRangePickerProps } from './types';

export { PRESET_LABEL_KEYS, RELATIVE_RANGE_PRESETS, resolveDateRangePreset };
export type { DateRange, DateRangeChangeDetail, DateRangePickerProps, DateRangePreset, RelativeRangePresetId, ResolvedDateRange };

type Clock = readonly [number, number, number, number];
const START_OF_DAY: Clock = [0, 0, 0, 0];
const END_OF_DAY: Clock = [23, 59, 59, 999];

function atClock(day: Date, from: Date | null, fallback: Clock): Date {
  const [hours, minutes, seconds, ms] = from
    ? [from.getHours(), from.getMinutes(), from.getSeconds(), from.getMilliseconds()]
    : fallback;
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes, seconds, ms);
}

function monthsBetween(a: Date, b: Date): number {
  return (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
}

/** Date-range picker with optional relative presets and time-of-day controls. */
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
  preset: presetProp,
  withTime = false,
  style,
}: DateRangePickerProps) {
  const styles = useStyles(createStyles);
  const names = getCalendarNames(locale);
  const text = useDateRangeText(locale);
  const [ownPreset, setOwnPreset] = useState<string | null>(null);
  const activePreset = presetProp !== undefined ? presetProp : ownPreset;
  const [visibleMonth, setVisibleMonth] = useState<Date>(() => {
    const base = defaultMonth ?? value.start ?? clampDate(new Date(), minDate, maxDate);
    return makeDate(base.getFullYear(), base.getMonth(), 1);
  });
  const [hovered, setHovered] = useState<Date | null>(null);
  const previewEnd = value.start && !value.end ? hovered : value.end;
  const months = Math.max(1, numberOfMonths);
  const visibleMonths = Array.from({ length: months }, (_, offset) => addMonths(visibleMonth, offset));
  const visibleTitles = visibleMonths.map((m) => capitalizeFirst(names.monthTitle(m)));
  useAnnounceOnIos(visibleTitles.join(', '));

  const emitCustom = (next: DateRange): void => {
    setOwnPreset(null);
    onChange(next, { preset: null });
  };

  const selectDate = (date: Date): void => {
    if (isOutOfRange(date, minDate, maxDate)) return;
    const { start, end } = value;
    const clock = (day: Date, from: Date | null, fallback: Clock): Date =>
      withTime ? atClock(day, from, fallback) : day;
    if (!start || end) emitCustom({ start: clock(date, start, START_OF_DAY), end: null });
    else if (startOfDay(date).getTime() < startOfDay(start).getTime())
      emitCustom({ start: clock(date, start, START_OF_DAY), end: clock(start, null, END_OF_DAY) });
    else emitCustom({ start, end: clock(date, null, END_OF_DAY) });
  };

  const changeTime = (bound: 'start' | 'end', date: Date): void => {
    const next = { ...value, [bound]: date };
    if (next.start && next.end && next.start.getTime() > next.end.getTime()) {
      emitCustom({ start: next.end, end: next.start });
    } else {
      emitCustom(next);
    }
  };

  const selectPreset = (item: DateRangePreset): void => {
    const range = item.range(new Date());
    setOwnPreset(item.id);
    const first = monthsBetween(range.start, range.end) < months ? range.start : addMonths(range.end, 1 - months);
    setVisibleMonth(makeDate(first.getFullYear(), first.getMonth(), 1));
    onChange({ start: range.start, end: range.end }, { preset: item.id });
  };

  return (
    <View style={[styles.root, style]}>
      {presets && presets.length > 0 ? (
        <DateRangePresets presets={presets} activeId={activePreset} text={text} onSelect={selectPreset} />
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
            <Text accessibilityLiveRegion="polite" style={styles.title}>{visibleTitles[offset]}</Text>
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
          <DateRangeTime label={text.t('tempest.dateRange.start')} date={value.start} text={text} onChange={(d) => changeTime('start', d)} />
          <DateRangeTime label={text.t('tempest.dateRange.end')} date={value.end} text={text} onChange={(d) => changeTime('end', d)} />
        </View>
      ) : null}
    </View>
  );
}
