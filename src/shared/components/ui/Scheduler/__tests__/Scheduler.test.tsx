import { act, fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { slotAt } from '../format';
import { Scheduler } from '../index';
import type { SchedulerEvent } from '../layout';

const MONDAY = new Date(2026, 5, 15, 10, 30);

const EVENTS: SchedulerEvent[] = [
  { id: 'a', title: 'Reunião', start: new Date(2026, 5, 15, 9, 0), end: new Date(2026, 5, 15, 10, 0) },
  { id: 'b', title: 'Almoço', start: new Date(2026, 5, 15, 9, 30), end: new Date(2026, 5, 15, 11, 0) },
  { id: 'c', title: 'Feriado', start: new Date(2026, 5, 16), end: new Date(2026, 5, 17), allDay: true },
];

describe('Scheduler', () => {
  test('places overlapping events side by side and reports taps', async () => {
    const onEventClick = jest.fn();
    const { getByRole } = await render(
      <Scheduler events={EVENTS} anchor={MONDAY} now={MONDAY} days={3} startHour={8} endHour={12} hourHeight={60} onEventClick={onEventClick} />
    );
    const first = getByRole('button', { name: /^Reunião/ });
    const second = getByRole('button', { name: /^Almoço/ });
    const a = StyleSheet.flatten(first.props.style);
    const b = StyleSheet.flatten(second.props.style);
    expect(a).toMatchObject({ top: 60, height: 60, width: '50%', left: '0%' });
    expect(b).toMatchObject({ top: 90, height: 90, width: '50%', left: '50%' });
    await fireEvent.press(second);
    expect(onEventClick).toHaveBeenCalledWith(EVENTS[1]);
  });

  test('renders all-day events in their own lane', async () => {
    const onEventClick = jest.fn();
    const { getByRole, getByText } = await render(
      <Scheduler events={EVENTS} anchor={MONDAY} now={MONDAY} days={3} onEventClick={onEventClick} />
    );
    expect(getByText('Dia inteiro')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Feriado' }));
    expect(onEventClick).toHaveBeenCalledWith(EVENTS[2]);
  });

  test('a tap on empty space reports the snapped instant', async () => {
    const onSlotClick = jest.fn();
    const { getAllByTestId } = await render(
      <Scheduler events={[]} anchor={MONDAY} now={MONDAY} days={1} startHour={8} endHour={12} hourHeight={60} onSlotClick={onSlotClick} />
    );
    const [slot] = getAllByTestId(/^scheduler-slot-/);
    await fireEvent.press(slot, { nativeEvent: { locationY: 100 } });
    expect(onSlotClick).toHaveBeenCalledWith(new Date(2026, 5, 15, 9, 30));
  });

  test('the column does not group its events for screen readers', async () => {
    const { getAllByTestId, getByRole } = await render(
      <Scheduler events={EVENTS} anchor={MONDAY} now={MONDAY} days={1} startHour={8} endHour={12} onSlotClick={jest.fn()} onEventClick={jest.fn()} />
    );
    const [column] = getAllByTestId(/^scheduler-day-/);
    expect(column.props.accessible).toBeFalsy();
    expect(getByRole('button', { name: /^Reunião/ }).props.accessible).toBe(true);
  });

  test('a tap on an event never creates a slot, even without onEventClick', async () => {
    const onSlotClick = jest.fn();
    const { getByRole } = await render(
      <Scheduler events={EVENTS} anchor={MONDAY} now={MONDAY} days={1} startHour={8} endHour={12} hourHeight={60} onSlotClick={onSlotClick} />
    );
    await fireEvent.press(getByRole('button', { name: /^Reunião/ }), { nativeEvent: { locationY: 5 } });
    expect(onSlotClick).not.toHaveBeenCalled();
  });

  test('the now line sits on today only and can be hidden', async () => {
    const { getAllByTestId, queryByTestId, rerender } = await render(
      <Scheduler events={[]} anchor={MONDAY} now={MONDAY} days={3} />
    );
    expect(getAllByTestId('scheduler-now', { includeHiddenElements: true })).toHaveLength(1);
    await rerender(<Scheduler events={[]} anchor={MONDAY} now={MONDAY} days={3} showCurrentTime={false} />);
    expect(queryByTestId('scheduler-now', { includeHiddenElements: true })).toBeNull();
  });

  test('ticks the real clock each minute when now is not pinned', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 5, 15, 10, 0));
    const { getByTestId } = await render(<Scheduler events={[]} days={1} startHour={8} endHour={12} hourHeight={60} />);
    const top = () => StyleSheet.flatten(getByTestId('scheduler-now', { includeHiddenElements: true }).props.style).top;
    expect(top()).toBe(120);
    await act(async () => {
      jest.setSystemTime(new Date(2026, 5, 15, 10, 29));
      jest.advanceTimersByTime(60_000);
    });
    expect(top()).toBe(150);
    jest.useRealTimers();
  });

  test('slotAt clamps to the window', () => {
    const day = new Date(2026, 5, 15);
    expect(slotAt(day, 2, { startMinute: 480, endMinute: 720 }, 30)).toEqual(new Date(2026, 5, 15, 12, 0));
    expect(slotAt(day, -1, { startMinute: 480, endMinute: 720 }, 30)).toEqual(new Date(2026, 5, 15, 8, 0));
  });
});
