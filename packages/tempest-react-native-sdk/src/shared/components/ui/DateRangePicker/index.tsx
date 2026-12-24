import { useState } from 'react';
import { Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { CALENDAR_MESSAGES } from '../../../../services/i18n/messages/calendar';
import { DATE_RANGE_MESSAGES } from '../../../../services/i18n/messages/dateRange';
import { useTempestText } from '../../../../services/i18n/useTempestText';

import { capitalizeFirst, getCalendarNames } from '../internal/calendarNames';
import { addMonths, isOutOfRange } from '../internal/dates';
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
import { DateRangeTime } from './DateRangeTime';
import { type DateRange, rangeDayState } from './rangeSelection';
import { createStyles } from './styles.module';
import type { DateRangePickerProps } from './types';
import { useDateRangeState } from './useDateRangeState';

export { PRESET_LABEL_KEYS, RELATIVE_RANGE_PRESETS, resolveDateRangePreset };
export type {
  DateRange,
  DateRangeChangeDetail,
  DateRangePickerProps,
  DateRangePreset,
  RelativeRangePresetId,
  ResolvedDateRange,
};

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
  const text = useTempestText(DATE_RANGE_MESSAGES, locale);
  const calendar = useTempestText(CALENDAR_MESSAGES, locale);
  const names = getCalendarNames(text.locale);
  const [hovered, setHovered] = useState<Date | null>(null);
  const months = Math.max(1, numberOfMonths);
  const state = useDateRangeState({
    value,
    onChange,
    months,
    defaultMonth,
    minDate,
    maxDate,
    presetProp,
    withTime,
  });

  const previewEnd = value.start && !value.end ? hovered : value.end;
  const visibleMonths = Array.from({ length: months }, (_, offset) =>
    addMonths(state.visibleMonth, offset),
  );
  const visibleTitles = visibleMonths.map((month) => capitalizeFirst(names.monthTitle(month)));
  useAnnounceOnIos(visibleTitles.join(', '));

  return (
    <View style={[styles.root, style]}>
      {presets && presets.length > 0 ? (
        <DateRangePresets
          presets={presets}
          activeId={state.activePreset}
          text={text}
          onSelect={state.selectPreset}
        />
      ) : null}
      <MonthHeader
        previousLabel={calendar.t('tempest.calendar.previous')}
        nextLabel={calendar.t('tempest.calendar.next')}
        onPrevious={() => state.setVisibleMonth((current) => addMonths(current, -1))}
        onNext={() => state.setVisibleMonth((current) => addMonths(current, 1))}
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
              onSelect={state.selectDate}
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
            onChange={(date) => state.changeTime('start', date)}
          />
          <DateRangeTime
            label={text.t('tempest.dateRange.end')}
            date={value.end}
            text={text}
            onChange={(date) => state.changeTime('end', date)}
          />
        </View>
      ) : null}
    </View>
  );
}
