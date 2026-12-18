import { fireEvent, render } from '@testing-library/react-native';
import { useState } from 'react';

import { getCalendarNames } from '../internal/calendarNames';
import { buildMonthGrid } from '../internal/dates';
import { Calendar } from '../Calendar';
import { DateRangePicker, type DateRange } from '../DateRangePicker';
import { nextRange } from '../DateRangePicker/rangeSelection';

describe('date grid helpers', () => {
  test('buildMonthGrid pads the month to 42 days from the week start', () => {
    const sunday = buildMonthGrid(new Date(2026, 11, 15), 0);
    const monday = buildMonthGrid(new Date(2026, 11, 15), 1);

    expect(sunday).toHaveLength(42);
    expect(sunday[0]).toEqual(new Date(2026, 10, 29));
    expect(monday[0]).toEqual(new Date(2026, 10, 30));
  });

  test('names come from Intl and fall back to the tables without it', () => {
    expect(getCalendarNames('en').weekdays[0]).toBe('Sun');
    expect(getCalendarNames('en').monthTitle(new Date(2026, 11, 1))).toBe(
      'December 2026'
    );
    expect(getCalendarNames('pt-BR').dayLabel(new Date(2026, 11, 6))).toBe(
      '6 de dezembro de 2026'
    );

    const original = Intl.DateTimeFormat;
    Object.defineProperty(Intl, 'DateTimeFormat', {
      configurable: true,
      value: () => {
        throw new Error('no Intl');
      },
    });
    try {
      const names = getCalendarNames('xx-fallback');
      expect(names.weekdays[1]).toBe('seg.');
      expect(names.monthTitle(new Date(2026, 2, 1))).toBe('março de 2026');
      expect(names.previous).toBe('Mês anterior');
    } finally {
      Object.defineProperty(Intl, 'DateTimeFormat', {
        configurable: true,
        value: original,
      });
    }
  });

  test('nextRange picks start, then an ordered end, then starts over', () => {
    const a = new Date(2026, 0, 10);
    const b = new Date(2026, 0, 5);
    expect(nextRange({ start: null, end: null }, a)).toEqual({
      start: a,
      end: null,
    });
    expect(nextRange({ start: a, end: null }, b)).toEqual({ start: b, end: a });
    expect(nextRange({ start: b, end: a }, a)).toEqual({ start: a, end: null });
  });
});

describe('Calendar', () => {
  test('selects a day uncontrolled and blocks days out of range', async () => {
    const onChange = jest.fn();
    const { getByRole, getByText } = await render(
      <Calendar
        defaultValue={new Date(2026, 11, 10)}
        minDate={new Date(2026, 11, 5)}
        onChange={onChange}
      />
    );

    expect(getByText('Dezembro de 2026')).toBeTruthy();
    expect(
      getByRole('button', { name: '10 de dezembro de 2026' }).props.accessibilityState
        .selected
    ).toBe(true);

    await fireEvent.press(getByRole('button', { name: '4 de dezembro de 2026' }));
    expect(onChange).not.toHaveBeenCalled();

    await fireEvent.press(getByRole('button', { name: '20 de dezembro de 2026' }));
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 11, 20));
    expect(
      getByRole('button', { name: '20 de dezembro de 2026' }).props.accessibilityState
        .selected
    ).toBe(true);
  });

  test('navigates months and reports them; English labels with locale', async () => {
    const onMonthChange = jest.fn();
    const { getByRole, getByText } = await render(
      <Calendar
        defaultValue={new Date(2026, 0, 15)}
        onMonthChange={onMonthChange}
        locale="en-US"
      />
    );

    await fireEvent.press(getByRole('button', { name: 'Previous month' }));

    expect(onMonthChange).toHaveBeenCalledWith(new Date(2025, 11, 1));
    expect(getByText('December 2025')).toBeTruthy();
  });

  test('controlled value only changes through the parent', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <Calendar value={new Date(2026, 5, 1)} onChange={onChange} />
    );

    await fireEvent.press(getByRole('button', { name: '2 de junho de 2026' }));

    expect(onChange).toHaveBeenCalledWith(new Date(2026, 5, 2));
    expect(
      getByRole('button', { name: '1 de junho de 2026' }).props.accessibilityState
        .selected
    ).toBe(true);
  });
});

describe('DateRangePicker', () => {
  test('picks a start then an end and renders one grid per month', async () => {
    function Harness() {
      const [range, setRange] = useState<DateRange>({ start: null, end: null });
      return (
        <DateRangePicker
          value={range}
          onChange={setRange}
          defaultMonth={new Date(2026, 2, 1)}
        />
      );
    }
    const { getByRole, getByText } = await render(<Harness />);

    expect(getByText('Março de 2026')).toBeTruthy();
    expect(getByText('Abril de 2026')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: '20 de março de 2026' }));
    await fireEvent.press(getByRole('button', { name: '10 de março de 2026' }));

    expect(
      getByRole('button', { name: '10 de março de 2026' }).props.accessibilityState
        .selected
    ).toBe(true);
    expect(
      getByRole('button', { name: '20 de março de 2026' }).props.accessibilityState
        .selected
    ).toBe(true);
    expect(
      getByRole('button', { name: '15 de março de 2026' }).props.accessibilityState
        .selected
    ).toBe(false);
  });

  test('ignores days outside the bounds and moves months', async () => {
    const onChange = jest.fn();
    const { getByRole, getByText } = await render(
      <DateRangePicker
        value={{ start: null, end: null }}
        onChange={onChange}
        numberOfMonths={1}
        defaultMonth={new Date(2026, 2, 1)}
        maxDate={new Date(2026, 2, 15)}
      />
    );

    await fireEvent.press(getByRole('button', { name: '16 de março de 2026' }));
    expect(onChange).not.toHaveBeenCalled();

    await fireEvent.press(getByRole('button', { name: 'Próximo mês' }));
    expect(getByText('Abril de 2026')).toBeTruthy();
  });

  test('clamps the initial month to minDate/maxDate only when no value or month is provided', async () => {
    const { getByText, rerender } = await render(
      <Calendar maxDate={new Date(2008, 11, 20)} />
    );
    expect(getByText('Dezembro de 2008')).toBeTruthy();

    await rerender(
      <Calendar
        key="future"
        minDate={new Date(2035, 4, 10)}
      />
    );
    expect(getByText('Maio de 2035')).toBeTruthy();

    await rerender(
      <Calendar
        key="explicit-value"
        defaultValue={new Date(2026, 11, 10)}
        maxDate={new Date(2008, 11, 20)}
      />
    );
    expect(getByText('Dezembro de 2026')).toBeTruthy();

    const { getByText: getRangeText } = await render(
      <DateRangePicker
        value={{ start: null, end: null }}
        onChange={jest.fn()}
        numberOfMonths={1}
        maxDate={new Date(2008, 11, 20)}
      />
    );
    expect(getRangeText('Dezembro de 2008')).toBeTruthy();
  });
});
