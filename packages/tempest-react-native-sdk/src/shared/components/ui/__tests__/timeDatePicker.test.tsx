import { fireEvent, render, within } from '@testing-library/react-native';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { displayValue, parseIsoDate } from '../DatePicker/dateValue';
import { DatePicker, type DatePickerMode } from '../DatePicker';
import { TimePicker } from '../TimePicker';
import { parseTime, to24Hour } from '../TimePicker/time';

describe('TimePicker', () => {
  test('parses and converts like the web SDK', () => {
    expect(parseTime('7:05')).toEqual({ hour24: 7, minute: 5 });
    expect(parseTime('24:00')).toEqual({ hour24: null, minute: null });
    expect(to24Hour(12, 'AM')).toBe(0);
    expect(to24Hour(12, 'PM')).toBe(12);
  });

  test('emits 24h HH:MM from the hour and minute columns', async () => {
    const onChange = jest.fn();
    const { getByRole, getByText, getByLabelText, queryByRole } = await render(
      <TimePicker
        label="Horário"
        helperText="Fuso local"
        value="09:30"
        onChange={onChange}
        minuteStep={15}
      />
    );

    expect(getByText('Fuso local')).toBeTruthy();
    expect(getByLabelText('Horas').props.role).toBe('radiogroup');
    expect(
      within(getByLabelText('Horas')).getByRole('radio', { name: '09' }).props
        .accessibilityState.checked
    ).toBe(true);
    expect(queryByRole('radio', { name: '05' })).toBeTruthy();
    expect(queryByRole('radio', { name: '35' })).toBeNull();

    await fireEvent.press(
      within(getByLabelText('Horas')).getByRole('radio', { name: '14' })
    );
    await fireEvent.press(getByRole('radio', { name: '45' }));

    expect(onChange.mock.calls).toEqual([['14:30'], ['09:45']]);
  });

  test('12h mode keeps the period and still emits 24h', async () => {
    const onChange = jest.fn();
    const { getByRole, getByLabelText } = await render(
      <TimePicker value="15:00" onChange={onChange} use12Hours locale="en" />
    );

    expect(getByRole('radio', { name: 'PM' }).props.accessibilityState.checked).toBe(
      true
    );
    await fireEvent.press(
      within(getByLabelText('Hours')).getByRole('radio', { name: '11' })
    );
    await fireEvent.press(getByRole('radio', { name: 'AM' }));

    expect(onChange.mock.calls).toEqual([['23:00'], ['03:00']]);
    expect(getByLabelText('Period')).toBeTruthy();
  });

  test('disabled blocks every pick', async () => {
    const onChange = jest.fn();
    const { getByLabelText } = await render(
      <TimePicker value="" onChange={onChange} disabled />
    );
    await fireEvent.press(
      within(getByLabelText('Horas')).getByRole('radio', { name: '10' })
    );
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('DatePicker', () => {
  test('value helpers reject impossible days and format per locale', () => {
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('2026-03')).toEqual(new Date(2026, 2, 1));
    expect(displayValue('2026-12-06', 'date', 'pt-BR')).toBe('06/12/2026');
    expect(displayValue('2026-12-06T08:15', 'datetime-local', 'en-US')).toBe(
      '12/06/2026 08:15'
    );
    expect(displayValue('08:15', 'time', 'pt-BR')).toBe('08:15');
  });

  function Harness({ mode, initial = '' }: { mode?: DatePickerMode; initial?: string }) {
    const [value, setValue] = useState(initial);
    return (
      <DatePicker
        label="Data"
        value={value}
        onChange={setValue}
        mode={mode}
        min="2026-12-02"
      />
    );
  }

  test('date mode opens a calendar, picks a day and shows it', async () => {
    const { getByRole, getByText, queryByText } = await render(
      <Harness initial="2026-12-10" />
    );

    expect(getByText('10/12/2026')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Data' }));

    await fireEvent.press(getByRole('button', { name: '1 de dezembro de 2026' }));
    expect(getByText('10/12/2026')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: '24 de dezembro de 2026' }));
    expect(getByText('24/12/2026')).toBeTruthy();
    expect(queryByText('dezembro de 2026')).toBeNull();
  });

  test('clear emits an empty value and the placeholder returns', async () => {
    const { getByRole, getByText } = await render(<Harness initial="2026-12-10" />);
    await fireEvent.press(getByRole('button', { name: 'Data' }));
    await fireEvent.press(getByRole('button', { name: 'Limpar' }));
    await fireEvent.press(getByRole('button', { name: 'Concluir' }));
    expect(getByText('Selecionar')).toBeTruthy();
  });

  test('month mode emits YYYY-MM and datetime-local keeps both halves', async () => {
    const onChange = jest.fn();
    const { getByRole, getByLabelText, rerender } = await render(
      <DatePicker value="2026-05" onChange={onChange} mode="month" label="Mês" />
    );
    await fireEvent.press(getByRole('button', { name: 'Mês' }));
    await fireEvent.press(getByRole('radio', { name: /^ago.* 2026$/ }));
    expect(onChange).toHaveBeenLastCalledWith('2026-08');

    await rerender(
      <DatePicker
        value="2026-05-04T10:20"
        onChange={onChange}
        mode="datetime-local"
        label="Quando"
      />
    );
    await fireEvent.press(getByRole('button', { name: 'Quando' }));
    await fireEvent.press(getByRole('button', { name: '7 de maio de 2026' }));
    expect(onChange).toHaveBeenLastCalledWith('2026-05-07T10:20');
    await fireEvent.press(
      within(getByLabelText('Horas')).getByRole('radio', { name: '18' })
    );
    expect(onChange).toHaveBeenLastCalledWith('2026-05-04T18:20');
  });

  test('shows the error instead of the helper text', async () => {
    const { getByText, queryByText } = await render(
      <DatePicker value="" onChange={jest.fn()} helperText="Dica" error="Obrigatório" />
    );
    expect(getByText('Obrigatório')).toBeTruthy();
    expect(queryByText('Dica')).toBeNull();
  });

  test('TimeColumn enables nestedScrollEnabled and scrolls to measured onLayout y', async () => {
    const scrollTo = jest
      .spyOn(ScrollView.prototype, 'scrollTo')
      .mockImplementation(() => {});
    try {
      const { getByLabelText } = await render(
        <TimePicker value="09:30" onChange={jest.fn()} minuteStep={15} />
      );
      const h09 = within(getByLabelText('Horas')).getByRole('radio', { name: '09' });
      let current = h09.parent;
      while (current && current.type !== 'RCTScrollView') {
        current = current.parent;
      }
      expect(current?.props.nestedScrollEnabled).toBe(true);
      await fireEvent(h09, 'layout', {
        nativeEvent: { layout: { x: 0, y: 500, width: 48, height: 60 } },
      });
      expect(scrollTo).toHaveBeenCalledWith({
        y: expect.any(Number),
        animated: false,
      });
      const lastCall = scrollTo.mock.calls[scrollTo.mock.calls.length - 1]?.[0] as {
        y: number;
        animated: boolean;
      };
      expect(lastCall.y).toBeGreaterThan(400);
      expect(lastCall.animated).toBe(false);
    } finally {
      scrollTo.mockRestore();
    }
  });

  test('datetime-local without value clamps emitted date to max, and MonthPicker clamps initial year', async () => {
    const onDateTimeChange = jest.fn();
    const { getByRole, getByLabelText } = await render(
      <DatePicker
        label="Quando"
        value=""
        onChange={onDateTimeChange}
        mode="datetime-local"
        max="2010-06-15"
      />
    );
    await fireEvent.press(getByRole('button', { name: 'Quando' }));
    await fireEvent.press(
      within(getByLabelText('Horas')).getByRole('radio', { name: '14' })
    );
    expect(onDateTimeChange).toHaveBeenCalledWith('2010-06-15T14:00');

    const { getByRole: getMonthRole, getByText } = await render(
      <DatePicker
        label="Mês"
        value=""
        onChange={jest.fn()}
        mode="month"
        max="2008-11"
      />
    );
    await fireEvent.press(getMonthRole('button', { name: 'Mês' }));
    expect(getByText('2008')).toBeTruthy();
  });
});
