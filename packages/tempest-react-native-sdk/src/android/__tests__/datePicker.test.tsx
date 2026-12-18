import { act, fireEvent, render, renderHook } from '@testing-library/react-native';
import { useState } from 'react';
import { Platform, Pressable, Text } from 'react-native';

import { MaterialDatePicker } from '../components/MaterialDatePicker';
import { defaultPickValue, parseDateValue } from '../components/MaterialDatePicker/dateValue';
import { usePickerSync } from '../components/MaterialDatePicker/usePickerSync';

jest.mock('@expo/ui/jetpack-compose', () => jest.requireActual('../__mocks__/jetpackCompose'));
jest.setTimeout(20_000);

const originalOS = Platform.OS;

function setOS(os: string): void {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

function picker(getByTestId: (id: string) => { props: Record<string, any> }) {
  return getByTestId('compose-date-picker').props;
}

beforeEach(() => setOS('android'));
afterEach(() => setOS(originalOS));

describe('MaterialDatePicker host sizing', () => {
  test('matches only the content height, so the Compose date pager gets a bounded width', async () => {
    const { getByTestId } = await render(
      <MaterialDatePicker value="2026-03-04" onChange={jest.fn()} />
    );
    const host = getByTestId('compose-host').props;
    expect(host.matchContents).toEqual({ vertical: true });
    expect(host.style).toEqual(expect.objectContaining({ alignSelf: 'stretch' }));
  });
});

describe('MaterialDatePicker value round-trip', () => {
  test('sends the day as UTC midnight and the bounds as local midnight', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <MaterialDatePicker
        value="2026-03-04"
        onChange={onChange}
        min="2026-01-01"
        max="2026-12-31"
      />
    );
    const props = picker(getByTestId);
    expect(props.initialDate).toBe('2026-03-04T00:00:00.000Z');
    expect(props.displayedComponents).toBe('date');
    expect(props.selectableDates.start.getTime()).toBe(new Date(2026, 0, 1).getTime());
    expect(props.selectableDates.end.getTime()).toBe(new Date(2026, 11, 31).getTime());
    expect(onChange).not.toHaveBeenCalled();

    await act(() => picker(getByTestId).onDateSelected(new Date(Date.UTC(2026, 4, 9))));
    expect(onChange).toHaveBeenCalledWith('2026-05-09');
  });

  test('time mode sends a local instant and emits HH:mm', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <MaterialDatePicker mode="time" value="08:30" onChange={onChange} is24Hour />
    );
    expect(picker(getByTestId).displayedComponents).toBe('hourAndMinute');
    expect(new Date(picker(getByTestId).initialDate).getHours()).toBe(8);
    expect(onChange).not.toHaveBeenCalled();

    const picked = new Date();
    picked.setHours(14, 5, 0, 0);
    await act(() => picker(getByTestId).onDateSelected(picked));
    expect(onChange).toHaveBeenCalledWith('14:05');
  });
});

describe('MaterialDatePicker empty field', () => {
  beforeEach(() => {
    jest.useFakeTimers({
      now: new Date(2026, 6, 1, 9, 5, 30),
      advanceTimers: true,
    });
  });
  afterEach(() => jest.useRealTimers());

  test.each([
    ['date', 'Selecionar data', '2026-07-01', '2026-07-01T00:00:00.000Z'],
    ['time', 'Selecionar horário', '09:05', new Date(2026, 6, 1, 9, 5).toISOString()],
  ] as const)(
    'an empty %s field preselects nothing and its button picks "now"',
    async (mode, placeholder, picked, initialDate) => {
      const onChange = jest.fn();
      const { getByRole, getByTestId, queryByTestId } = await render(
        <EmptyPicker mode={mode} onChange={onChange} />
      );
      expect(queryByTestId('compose-date-picker')).toBeNull();
      expect(onChange).not.toHaveBeenCalled();

      await fireEvent.press(getByRole('button', { name: placeholder }));
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(picked);
      expect(picker(getByTestId).initialDate).toBe(initialDate);
    }
  );

  test('the button keeps today inside min/max and honours a custom placeholder', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <MaterialDatePicker value="" onChange={onChange} max="2026-03-31" placeholder="Quando?" />
    );
    await fireEvent.press(getByRole('button', { name: 'Quando?' }));
    expect(onChange).toHaveBeenCalledWith('2026-03-31');
  });

  test('a disabled empty field does not open', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <MaterialDatePicker value="" onChange={onChange} disabled />
    );
    await fireEvent.press(getByRole('button', { name: 'Selecionar data' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  test('a field reset to empty by the parent collapses again', async () => {
    const onChange = jest.fn();
    const { rerender, getByRole, queryByTestId } = await render(
      <MaterialDatePicker value="2026-03-04" onChange={onChange} />
    );
    await rerender(<MaterialDatePicker value="" onChange={onChange} />);
    expect(queryByTestId('compose-date-picker')).toBeNull();
    expect(getByRole('button', { name: 'Selecionar data' })).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('MaterialDatePicker native events', () => {
  test('ignores an event that repeats the current value', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <MaterialDatePicker value="2026-03-04" onChange={onChange} />
    );
    await act(() => picker(getByTestId).onDateSelected(new Date(Date.UTC(2026, 2, 4))));
    expect(onChange).not.toHaveBeenCalled();
  });

  test('never drops a first event that differs from the value', async () => {
    const { result } = await renderHook(() => usePickerSync('', 'date'));
    let accepted = false;
    await act(() => {
      accepted = result.current.accept('2026-03-10');
    });
    expect(accepted).toBe(true);
  });

  test('a pick while disabled is not forwarded and remounts the picker on the value', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <MaterialDatePicker value="2026-03-04" onChange={onChange} disabled />
    );
    const before = getByTestId('compose-date-picker');
    await act(() => picker(getByTestId).onDateSelected(new Date(Date.UTC(2026, 2, 10))));
    expect(onChange).not.toHaveBeenCalled();
    expect(getByTestId('compose-date-picker')).not.toBe(before);
    expect(picker(getByTestId).initialDate).toBe('2026-03-04T00:00:00.000Z');
  });
});

function EmptyPicker({
  mode,
  onChange,
}: {
  mode: 'date' | 'time';
  onChange: (value: string) => void;
}) {
  const [value, setValue] = useState('');
  return (
    <MaterialDatePicker
      mode={mode}
      value={value}
      onChange={(next) => {
        onChange(next);
        setValue(next);
      }}
    />
  );
}

function ControlledPicker({
  initial,
  onChange,
}: {
  initial: string;
  onChange: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <MaterialDatePicker
        value={value}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
      />
      <Pressable accessibilityRole="button" onPress={() => setValue(initial)}>
        <Text>Reset</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setValue('2027-01-02')}>
        <Text>Ano novo</Text>
      </Pressable>
    </>
  );
}

describe('MaterialDatePicker parent changes', () => {
  test('keeps its own pick without remounting and follows a new parent value', async () => {
    const onChange = jest.fn();
    const { getByTestId, getByRole } = await render(
      <ControlledPicker initial="2026-03-04" onChange={onChange} />
    );
    await act(() => picker(getByTestId).onDateSelected(new Date(Date.UTC(2026, 2, 10))));
    expect(picker(getByTestId).initialDate).toBe('2026-03-04T00:00:00.000Z');

    await fireEvent.press(getByRole('button', { name: 'Ano novo' }));
    expect(picker(getByTestId).initialDate).toBe('2027-01-02T00:00:00.000Z');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('a reset to the original value remounts the picker on it', async () => {
    const onChange = jest.fn();
    const { getByTestId, getByRole } = await render(
      <ControlledPicker initial="2026-03-04" onChange={onChange} />
    );
    await act(() => picker(getByTestId).onDateSelected(new Date(Date.UTC(2026, 2, 10))));
    const before = getByTestId('compose-date-picker');

    await fireEvent.press(getByRole('button', { name: 'Reset' }));
    expect(getByTestId('compose-date-picker')).not.toBe(before);
    expect(picker(getByTestId).initialDate).toBe('2026-03-04T00:00:00.000Z');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('a parent that rejects the pick snaps the picker back', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <MaterialDatePicker value="2026-03-04" onChange={onChange} />
    );
    await act(() => picker(getByTestId).onDateSelected(new Date(Date.UTC(2026, 2, 10))));
    expect(onChange).toHaveBeenCalledWith('2026-03-10');
    expect(picker(getByTestId).initialDate).toBe('2026-03-04T00:00:00.000Z');
  });
});

describe('MaterialDatePicker chrome', () => {
  test('ignores a null pick and shows label and error', async () => {
    const onChange = jest.fn();
    const { getByTestId, getByText, getByRole } = await render(
      <MaterialDatePicker
        label="Nascimento"
        error="Obrigatório"
        value="2026-03-04"
        onChange={onChange}
      />
    );
    await act(() => picker(getByTestId).onDateSelected(null));
    expect(onChange).not.toHaveBeenCalled();
    expect(getByText('Nascimento')).toBeTruthy();
    expect(getByRole('alert')).toHaveTextContent('Obrigatório');
  });

  test('throws in development on iOS', async () => {
    setOS('ios');
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(<MaterialDatePicker value="" onChange={jest.fn()} />)).rejects.toThrow(
      'MaterialDatePicker is Android-only'
    );
  });
});

describe('MaterialDatePicker invalid values', () => {
  test.each([
    ['date', '2026-02-31', 'Selecionar data'],
    ['date', '2026-13-01', 'Selecionar data'],
    ['time', '24:00', 'Selecionar horário'],
    ['time', '25:99', 'Selecionar horário'],
  ] as const)('treats the impossible %s value %s as empty', async (mode, value, placeholder) => {
    const onChange = jest.fn();
    const { getByRole, queryByTestId } = await render(
      <MaterialDatePicker mode={mode} value={value} onChange={onChange} />
    );
    expect(queryByTestId('compose-date-picker')).toBeNull();
    expect(getByRole('button', { name: placeholder })).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  test('shows a time that carries seconds without emitting on mount', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <MaterialDatePicker mode="time" value="08:30:15" onChange={onChange} />
    );
    expect(new Date(picker(getByTestId).initialDate).getMinutes()).toBe(30);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('accepts the last minute of the day and days whose midnight is skipped', () => {
    expect(parseDateValue('23:59', 'time')?.getHours()).toBe(23);
    expect(parseDateValue('2018-11-04', 'date')?.getDate()).toBe(4);
  });

  test('an impossible bound never becomes the picked value', () => {
    const now = new Date(2026, 0, 10);
    expect(defaultPickValue('date', '2026-02-31', undefined, now)).toBe('2026-01-10');
  });
});
