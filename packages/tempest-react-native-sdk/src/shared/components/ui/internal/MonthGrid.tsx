import { type ComponentRef, useRef, useState } from 'react';
import {
  type KeyDownEvent,
  Platform,
  Pressable,
  type Role,
  Text,
  View,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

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

const WEEKS = [0, 1, 2, 3, 4, 5] as const;
const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

type WebKeyPayload = {
  key?: string;
  repeat?: boolean;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
};

/**
 * The 6x7 day grid of one month, shared by `Calendar`, `DateRangePicker` and
 * the `DatePicker` panel.
 *
 * On web it keeps the web SDK ARIA structure (`grid` → `row` → `gridcell` with
 * `aria-selected`) and keyboard contract (arrows move a roving focus by day
 * or week, Space selects on `keydown` without repeat, `Enter` is left to
 * `Pressable`, and modified keys are ignored). On Android and iOS a day is a
 * `button` with `selected` state and a full-date label, the roles TalkBack
 * and VoiceOver actually announce. `gridcell` is missing from React Native's
 * `Role` type but react-native-web forwards any role to the DOM, hence the
 * cast on `dayRole`.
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
  const isWeb = Platform.OS === 'web';
  const dayRole = (isWeb ? 'gridcell' : 'button') as Role;
  const cells = buildMonthGrid(month, weekStartsOn);
  const today = startOfDay(new Date());
  const [focused, setFocused] = useState<number | null>(null);
  const refs = useRef<(ComponentRef<typeof View> | null)[]>([]);

  const onKeyDown = (event: KeyDownEvent, index: number): void => {
    const native = event.nativeEvent as WebKeyPayload;
    if (native.altKey || native.ctrlKey || native.metaKey || native.shiftKey) {
      return;
    }
    const { key, repeat } = native;
    if (key === ' ' || key === 'Spacebar') {
      event.preventDefault();
      if (!repeat && !isDisabled(cells[index])) onSelect(cells[index]);
      return;
    }
    const step = key ? KEY_STEPS[key] : undefined;
    if (step === undefined) return;
    event.preventDefault();
    const target = Math.max(0, Math.min(DAYS_IN_GRID - 1, index + step));
    setFocused(target);
    refs.current[target]?.focus();
  };

  return (
    <View
      role={isWeb ? 'grid' : undefined}
      accessibilityLabel={names.monthTitle(month)}
      style={styles.table}>
      <View role={isWeb ? 'row' : undefined} style={styles.row}>
        {Array.from({ length: 7 }, (_, i) => (
          <Text
            key={i}
            role={isWeb ? 'columnheader' : undefined}
            aria-hidden={!isWeb}
            style={styles.weekday}>
            {names.weekdays[(i + weekStartsOn) % 7]}
          </Text>
        ))}
      </View>
      {WEEKS.map((week) => (
        <View key={week} role={isWeb ? 'row' : undefined} style={styles.row}>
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
                role={dayRole}
                accessibilityLabel={names.dayLabel(date)}
                accessibilityState={{ selected: state.selected, disabled }}
                aria-selected={isWeb ? state.selected : undefined}
                aria-current={isSameDay(date, today) ? 'date' : undefined}
                tabIndex={isWeb ? (focusTarget ? 0 : -1) : undefined}
                disabled={disabled}
                onPress={() => onSelect(date)}
                onHoverIn={onHover ? () => onHover(date) : undefined}
                onKeyDown={isWeb ? (event) => onKeyDown(event, index) : undefined}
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
