import { useState } from 'react';

import { addMonths, clampDate, isOutOfRange, makeDate, startOfDay } from '../internal/dates';
import type { DateRangeChangeDetail, DateRangePreset } from './dateRangePresets';
import type { DateRange } from './rangeSelection';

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

type UseDateRangeStateOptions = {
  value: DateRange;
  onChange: (range: DateRange, detail: DateRangeChangeDetail) => void;
  months: number;
  defaultMonth?: Date;
  minDate?: Date;
  maxDate?: Date;
  presetProp?: string | null;
  withTime: boolean;
};

/** Selection, preset tracking, visible month and time-swap logic for `DateRangePicker`. */
export function useDateRangeState({
  value,
  onChange,
  months,
  defaultMonth,
  minDate,
  maxDate,
  presetProp,
  withTime,
}: UseDateRangeStateOptions) {
  const [ownPreset, setOwnPreset] = useState<string | null>(null);
  const activePreset = presetProp !== undefined ? presetProp : ownPreset;
  const [visibleMonth, setVisibleMonth] = useState<Date>(() => {
    const base = defaultMonth ?? value.start ?? clampDate(new Date(), minDate, maxDate);
    return makeDate(base.getFullYear(), base.getMonth(), 1);
  });

  const emitCustom = (next: DateRange): void => {
    setOwnPreset(null);
    onChange(next, { preset: null });
  };

  const selectDate = (date: Date): void => {
    if (isOutOfRange(date, minDate, maxDate)) return;
    const { start, end } = value;
    const clock = (day: Date, from: Date | null, fallback: Clock): Date =>
      withTime ? atClock(day, from, fallback) : day;
    if (!start || end) {
      emitCustom({ start: clock(date, start, START_OF_DAY), end: null });
    } else if (startOfDay(date).getTime() < startOfDay(start).getTime()) {
      emitCustom({
        start: clock(date, start, START_OF_DAY),
        end: clock(start, null, END_OF_DAY),
      });
    } else {
      emitCustom({ start, end: clock(date, null, END_OF_DAY) });
    }
  };

  const changeTime = (bound: 'start' | 'end', date: Date): void => {
    const next = { ...value, [bound]: date };
    if (next.start && next.end && next.start.getTime() > next.end.getTime()) {
      emitCustom({ start: next.end, end: next.start });
      return;
    }
    emitCustom(next);
  };

  const selectPreset = (item: DateRangePreset): void => {
    const range = item.range(new Date());
    setOwnPreset(item.id);
    const first =
      monthsBetween(range.start, range.end) < months
        ? range.start
        : addMonths(range.end, 1 - months);
    setVisibleMonth(makeDate(first.getFullYear(), first.getMonth(), 1));
    onChange({ start: range.start, end: range.end }, { preset: item.id });
  };

  return {
    activePreset,
    visibleMonth,
    setVisibleMonth,
    selectDate,
    changeTime,
    selectPreset,
  };
}
