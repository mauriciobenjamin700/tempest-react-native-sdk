import { type ComponentRef, useRef, useState } from 'react';
import {
  type KeyDownEvent,
  Platform,
  Pressable,
  type Role,
  Text,
  View,
} from 'react-native';

import { useStyles } from '@/shared/hooks';

import type { CalendarNames } from './calendarNames';
import {
  buildMonthGrid,
  DAYS_IN_GRID,
  isSameDay,
  startOfDay,
  type WeekStart,
} from './dates';
import { createMonthGridStyles } from './monthGrid.styles';

/** Visual state of one day cell. */
export type DayState = {
  selected: boolean;
  inRange?: boolean;
  isStart?: boolean;
  isEnd?: boolean;
};

/** Props of {@link MonthGrid}. */
export type MonthGridProps = {
  month: Date;
  weekStartsOn: WeekStart;
  names: CalendarNames;
  dayState: (date: Date) => DayState;
  isDisabled: (date: Date) => boolean;
  onSelect: (date: Date) => void;
  onHover?: (date: Date | null) => void;
};

const IS_WEB = Platform.OS === 'web';
const WEEKS = [0, 1, 2, 3, 4, 5] as const;
const DAY_ROLE = (IS_WEB ? 'gridcell' : 'button') as Role;
const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

/**
 * The 6x7 day grid of one month, shared by `Calendar`, `DateRangePicker` and
 * the `DatePicker` panel.
 *
 * On web it keeps the web SDK ARIA structure (`grid` → `row` → `gridcell`) and
 * keyboard contract (arrows move a roving focus by day or week, Enter/Space
 * select). On Android and iOS a day is a `button` with `selected` state and a
 * full-date label, the roles TalkBack and VoiceOver actually announce.
 * `gridcell` is missing from React Native's `Role` type but react-native-web
 * forwards any role to the DOM, hence the cast on `DAY_ROLE`.
 *
 * @returns The weekday header and the day cells.
 */
export function MonthGrid({
  month,
  weekStartsOn,
  names,
  dayState,
  isDisabled,
  onSelect,
  onHover,
}: MonthGridProps) {
  const styles = useStyles(createMonthGridStyles);
  const cells = buildMonthGrid(month, weekStartsOn);
  const today = startOfDay(new Date());
  const [focused, setFocused] = useState<number | null>(null);
  const refs = useRef<(ComponentRef<typeof View> | null)[]>([]);

  const onKeyDown = (event: KeyDownEvent, index: number): void => {
    const { key } = event.nativeEvent;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (!isDisabled(cells[index])) onSelect(cells[index]);
      return;
    }
    const step = KEY_STEPS[key];
    if (step === undefined) return;
    event.preventDefault();
    const target = Math.max(0, Math.min(DAYS_IN_GRID - 1, index + step));
    setFocused(target);
    refs.current[target]?.focus();
  };

  return (
    <View
      role={IS_WEB ? 'grid' : undefined}
      accessibilityLabel={names.monthTitle(month)}
      style={styles.table}>
      <View role={IS_WEB ? 'row' : undefined} style={styles.row}>
        {Array.from({ length: 7 }, (_, i) => (
          <Text
            key={i}
            role={IS_WEB ? 'columnheader' : undefined}
            aria-hidden={!IS_WEB}
            style={styles.weekday}>
            {names.weekdays[(i + weekStartsOn) % 7]}
          </Text>
        ))}
      </View>
      {WEEKS.map((week) => (
        <View key={week} role={IS_WEB ? 'row' : undefined} style={styles.row}>
          {cells.slice(week * 7, week * 7 + 7).map((date, dayOfWeek) => {
            const index = week * 7 + dayOfWeek;
            const state = dayState(date);
            const disabled = isDisabled(date);
            const inMonth = date.getMonth() === month.getMonth();
            const focusTarget =
              focused === null ? inMonth && date.getDate() === 1 : focused === index;
            return (
              <Pressable
                key={index}
                ref={(node) => {
                  refs.current[index] = node;
                }}
                role={DAY_ROLE}
                accessibilityLabel={names.dayLabel(date)}
                accessibilityState={{ selected: state.selected, disabled }}
                aria-current={isSameDay(date, today) ? 'date' : undefined}
                tabIndex={IS_WEB ? (focusTarget ? 0 : -1) : undefined}
                disabled={disabled}
                onPress={() => onSelect(date)}
                onHoverIn={onHover ? () => onHover(date) : undefined}
                onKeyDown={IS_WEB ? (event) => onKeyDown(event, index) : undefined}
                style={({ pressed }) => [
                  styles.day,
                  pressed && styles.dayPressed,
                  state.inRange && styles.dayInRange,
                  state.selected && styles.daySelected,
                  state.isStart && !state.isEnd && styles.dayRangeStart,
                  state.isEnd && !state.isStart && styles.dayRangeEnd,
                  isSameDay(date, today) && !state.selected && styles.dayToday,
                  disabled && styles.dayDisabled,
                ]}>
                <Text
                  style={[
                    styles.dayText,
                    !inMonth && styles.dayTextOutside,
                    state.selected && styles.dayTextSelected,
                  ]}>
                  {date.getDate()}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
