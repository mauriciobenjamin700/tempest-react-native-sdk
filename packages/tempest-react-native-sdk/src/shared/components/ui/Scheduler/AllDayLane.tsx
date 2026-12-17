import { Pressable, Text, View } from 'react-native';

import type { DateLabel } from './format';
import type { SchedulerEvent } from './layout';
import type { createStyles } from './styles.module';

type Styles = ReturnType<typeof createStyles>;

type AllDayLaneProps = {
  items: { event: SchedulerEvent; dayIndex: number; span: number }[];
  dayCount: number;
  label: string;
  styles: Styles;
  onEventClick?: (event: SchedulerEvent) => void;
};

/**
 * The lane above the grid for all-day events, one row per event, each
 * spanning its days. Renders nothing when there are none.
 */
export function SchedulerAllDayLane({ items, dayCount, label, styles, onEventClick }: AllDayLaneProps) {
  if (items.length === 0) {
    return null;
  }
  return (
    <View style={styles.allDayLane}>
      <Text style={styles.gutterText}>{label}</Text>
      <View style={styles.allDayTrack}>
        {items.map(({ event, dayIndex, span }) => (
          <Pressable
            key={event.id}
            accessibilityRole="button"
            accessibilityLabel={event.title}
            disabled={!onEventClick}
            onPress={() => onEventClick?.(event)}
            style={[styles.allDayEvent, { marginLeft: `${(dayIndex / dayCount) * 100}%`, width: `${(span / dayCount) * 100}%` }]}>
            <Text style={styles.eventText} numberOfLines={1}>
              {event.title}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

type HourGutterProps = {
  marks: number[];
  startMinute: number;
  span: number;
  height: number;
  timeLabel: DateLabel;
  styles: Styles;
};

/** The hour labels left of the grid, each nudged up to sit on its line. */
export function SchedulerHourGutter({ marks, startMinute, span, height, timeLabel, styles }: HourGutterProps) {
  return (
    <View style={[styles.gutter, { height }]}>
      {marks.map((minute) => (
        <Text key={minute} style={[styles.hourLabel, { top: Math.max(0, ((minute - startMinute) / span) * height - 6) }]}>
          {timeLabel(new Date(2026, 0, 1, Math.floor(minute / 60), minute % 60))}
        </Text>
      ))}
    </View>
  );
}
