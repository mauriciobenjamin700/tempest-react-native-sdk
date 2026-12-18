import type { ReactNode } from 'react';
import { type GestureResponderEvent, Pressable, StyleSheet, Text, View } from 'react-native';

import { renderTextChildren } from '../../../utils/renderTextChildren';

import type { DateLabel } from './format';
import type { PlacedEvent, SchedulerEvent } from './layout';
import type { createStyles } from './styles.module';

type DayColumnProps = {
  label: string;
  isToday: boolean;
  height: number;
  marks: number[];
  span: number;
  startMinute: number;
  placed: PlacedEvent[];
  nowFraction: number | null;
  timeLabel: DateLabel;
  styles: ReturnType<typeof createStyles>;
  renderEvent?: (event: SchedulerEvent) => ReactNode;
  onEventClick?: (event: SchedulerEvent) => void;
  onSlotPress?: (fraction: number) => void;
};

/**
 * One day of the time grid: hour lines, the events placed in it (side by side
 * when they overlap) and the current-time line. The empty-space target is a
 * `Pressable` filling the column *behind* the events, as their sibling, not
 * their parent: an accessible parent would make VoiceOver/TalkBack read the
 * whole column as one element and the events would stop being focusable on
 * their own. Being siblings also means a tap on an event (even a disabled one,
 * when `onEventClick` is absent) never reaches the slot target, mirroring the
 * web's `event.target !== event.currentTarget` guard, and `locationY` is always
 * relative to the full-height slot target.
 */
export function SchedulerDayColumn({
  label,
  isToday,
  height,
  marks,
  span,
  startMinute,
  placed,
  nowFraction,
  timeLabel,
  styles,
  renderEvent,
  onEventClick,
  onSlotPress,
}: DayColumnProps) {
  return (
    <View style={[styles.dayColumn, isToday && styles.todayColumn, { height }]} testID={`scheduler-day-${label}`}>
      {marks.map((minute) => (
        <View key={minute} pointerEvents="none" style={[styles.hourLine, { top: ((minute - startMinute) / span) * height }]} />
      ))}
      <Pressable
        accessibilityLabel={label}
        accessibilityRole={onSlotPress ? 'button' : undefined}
        accessible={Boolean(onSlotPress)}
        disabled={!onSlotPress}
        onPress={(event: GestureResponderEvent) => onSlotPress?.(height > 0 ? event.nativeEvent.locationY / height : 0)}
        style={StyleSheet.absoluteFill}
        testID={`scheduler-slot-${label}`}
      />
      {placed.map((item) => (
        <Pressable
          key={`${item.event.id}-${item.dayIndex}`}
          accessibilityRole="button"
          accessibilityLabel={`${item.event.title} — ${timeLabel(item.event.start)}`}
          accessibilityState={{ disabled: !onEventClick }}
          disabled={!onEventClick}
          onPress={() => onEventClick?.(item.event)}
          style={[
            styles.event,
            {
              top: item.top * height,
              height: item.height * height,
              left: `${(item.column / item.columns) * 100}%`,
              width: `${(1 / item.columns) * 100}%`,
            },
          ]}>
          {renderEvent ? (
            renderTextChildren(renderEvent(item.event), styles.eventText)
          ) : (
            <>
              <Text style={styles.eventTime} numberOfLines={1}>
                {timeLabel(item.event.start)}
              </Text>
              <Text style={styles.eventText} numberOfLines={2}>
                {item.event.title}
              </Text>
            </>
          )}
        </Pressable>
      ))}
      {nowFraction !== null ? (
        <View testID="scheduler-now" pointerEvents="none" accessibilityElementsHidden style={[styles.nowLine, { top: nowFraction * height }]} />
      ) : null}
    </View>
  );
}
