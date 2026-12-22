import type { ReactNode } from 'react';
import { ScrollView, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { SCHEDULER_MESSAGES } from '../../../../services/i18n/messages/scheduler';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { SchedulerAllDayLane, SchedulerHourGutter } from './AllDayLane';
import { SchedulerDayColumn } from './DayColumn';
import { dateLabel, plainTime, slotAt } from './format';
import {
  dayRange,
  type DayWindow,
  fractionOfWindow,
  hourMarks,
  isSameDay,
  layoutAllDay,
  layoutEvents,
  type PlacedEvent,
  type SchedulerEvent,
} from './layout';
import { createStyles } from './styles.module';
import { useSchedulerClock } from './useSchedulerClock';

export type { DayWindow, PlacedEvent, SchedulerEvent };

/**
 * Props of {@link Scheduler}, the web SDK's. Divergences: "click" is a tap
 * (names kept for parity); `style` replaces `className`; native additions
 * `hourHeight` and `maxHeight` size the scrolling grid.
 */
export type SchedulerProps = {
  /** Events to place. Instants are read in the device's local time. */
  events: readonly SchedulerEvent[];
  /** Any day within the range to show. Default: today. */
  anchor?: Date;
  /** How many consecutive days to render. `1` is a day view, `7` a week. Default `7`. */
  days?: number;
  /** First visible hour, `0`–`23`. Default `8`. */
  startHour?: number;
  /** Last visible hour, `1`–`24`. Default `20`. */
  endHour?: number;
  /** Minutes a tap on empty space snaps to. Default `30`. */
  snapMinutes?: number;
  /** Called when an event is tapped. */
  onEventClick?: (event: SchedulerEvent) => void;
  /** Called with the snapped instant when empty space is tapped. */
  onSlotClick?: (start: Date) => void;
  /** Render an event's contents. Defaults to its start time and title. */
  renderEvent?: (event: SchedulerEvent) => ReactNode;
  /** Locale for the day and hour labels and `tempest.scheduler.*`. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Draw the current-time line. Default `true`. */
  showCurrentTime?: boolean;
  /** Fixed "now" for the indicator. Default: the real clock, ticking each minute. */
  now?: Date;
  /** Height of one hour in px. Default `48`. */
  hourHeight?: number;
  /** Height cap of the scrolling grid. Default `512` (the web `32rem`). */
  maxHeight?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * An agenda: events placed on a time grid across consecutive days.
 *
 * Overlapping events share a cluster's column count so widths line up, and a
 * column is reused as soon as it frees (layout ported unchanged from the web
 * SDK). Times are local; an event crossing midnight is split into both days.
 * On a phone, `days={1}` or `3` reads better than a full week.
 * @example
 * <Scheduler events={bookings} days={3} startHour={7} endHour={21} onEventClick={(e) => open(e.id)} onSlotClick={createAt} />
 */
export function Scheduler({
  events,
  anchor,
  days: dayCount = 7,
  startHour = 8,
  endHour = 20,
  snapMinutes = 30,
  onEventClick,
  onSlotClick,
  renderEvent,
  locale: localeProp,
  showCurrentTime = true,
  now,
  hourHeight = 48,
  maxHeight = 512,
  style,
}: SchedulerProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(SCHEDULER_MESSAGES, localeProp);
  const { locale } = text;
  const reference = useSchedulerClock(now, showCurrentTime);
  const window: DayWindow = { startMinute: startHour * 60, endMinute: endHour * 60 };
  const span = window.endMinute - window.startMinute;
  const height = (span / 60) * hourHeight;
  const dayList = dayRange(new Date((anchor ?? reference).toDateString()), dayCount);
  const placed = layoutEvents({ events, days: dayList, window });
  const allDay = layoutAllDay({ events, days: dayList });
  const marks = hourMarks(window);
  const dayLabel = dateLabel(locale, { weekday: 'short', day: 'numeric' }, (d) => String(d.getDate()));
  const timeLabel = dateLabel(locale, { hour: '2-digit', minute: '2-digit' }, plainTime);
  const nowFraction = showCurrentTime ? fractionOfWindow(reference, window) : null;
  const todayIndex = dayList.findIndex((day) => isSameDay(day, reference));

  return (
    <View style={[styles.wrapper, style]}>
      <View style={styles.head}>
        <View style={styles.gutter} />
        {dayList.map((day, index) => (
          <Text key={day.toISOString()} style={[styles.dayHead, index === todayIndex && styles.today]}>
            {dayLabel(day)}
          </Text>
        ))}
      </View>
      <SchedulerAllDayLane
        items={allDay}
        dayCount={dayCount}
        label={text.t('tempest.scheduler.allDay')}
        styles={styles}
        onEventClick={onEventClick}
      />
      <ScrollView style={{ maxHeight }} accessibilityLabel={text.t('tempest.scheduler.grid')}>
        <View style={styles.body}>
          <SchedulerHourGutter marks={marks} startMinute={window.startMinute} span={span} height={height} timeLabel={timeLabel} styles={styles} />
          {dayList.map((day, index) => (
            <SchedulerDayColumn
              key={day.toISOString()}
              label={dayLabel(day)}
              isToday={index === todayIndex}
              height={height}
              marks={marks}
              span={span}
              startMinute={window.startMinute}
              placed={placed.filter((item) => item.dayIndex === index)}
              nowFraction={index === todayIndex ? nowFraction : null}
              timeLabel={timeLabel}
              styles={styles}
              renderEvent={renderEvent}
              onEventClick={onEventClick}
              onSlotPress={onSlotClick ? (fraction) => onSlotClick(slotAt(day, fraction, window, snapMinutes)) : undefined}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
