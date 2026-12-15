import { act, fireEvent, render } from '@testing-library/react-native';
import { useState } from 'react';
import { Platform, Pressable, Text } from 'react-native';

import { MaterialDatePicker } from '../components/MaterialDatePicker';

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

describe('MaterialDatePicker value round-trip', () => {
  test('sends the day as UTC midnight and the bounds as local midnight', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <MaterialDatePicker value="2026-03-04" onChange={onChange} min="2026-01-01" max="2026-12-31" />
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

describe('MaterialDatePicker mount events', () => {
  test.each(['date', 'time'] as const)('an empty %s field stays empty on mount', async (mode) => {
    const onChange = jest.fn();
    const { getByTestId, getByText } = await render(
      <MaterialDatePicker mode={mode} value="" onChange={onChange} helperText="Nenhuma data" />
    );
    expect(onChange).not.toHaveBeenCalled();
    expect(getByText('Nenhuma data')).toBeTruthy();

    await act(() => picker(getByTestId).onDateSelected(new Date(Date.UTC(2026, 6, 1, 12))));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('ignores an event that repeats the current value', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(<MaterialDatePicker value="2026-03-04" onChange={onChange} />);
    await act(() => picker(getByTestId).onDateSelected(new Date(Date.UTC(2026, 2, 4))));
    expect(onChange).not.toHaveBeenCalled();
  });

  test('an empty field remounted by the parent stays empty', async () => {
    const onChange = jest.fn();
    const { rerender } = await render(<MaterialDatePicker value="2026-03-04" onChange={onChange} />);
    await rerender(<MaterialDatePicker value="" onChange={onChange} />);
    expect(onChange).not.toHaveBeenCalled();
  });
});

function ControlledPicker({ initial, onChange }: { initial: string; onChange: (value: string) => void }) {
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
    const { getByTestId, getByRole } = await render(<ControlledPicker initial="2026-03-04" onChange={onChange} />);
    await act(() => picker(getByTestId).onDateSelected(new Date(Date.UTC(2026, 2, 10))));
    expect(picker(getByTestId).initialDate).toBe('2026-03-04T00:00:00.000Z');

    await fireEvent.press(getByRole('button', { name: 'Ano novo' }));
    expect(picker(getByTestId).initialDate).toBe('2027-01-02T00:00:00.000Z');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('a reset to the original value remounts the picker on it', async () => {
    const onChange = jest.fn();
    const { getByTestId, getByRole } = await render(<ControlledPicker initial="2026-03-04" onChange={onChange} />);
    await act(() => picker(getByTestId).onDateSelected(new Date(Date.UTC(2026, 2, 10))));
    const before = getByTestId('compose-date-picker');

    await fireEvent.press(getByRole('button', { name: 'Reset' }));
    expect(getByTestId('compose-date-picker')).not.toBe(before);
    expect(picker(getByTestId).initialDate).toBe('2026-03-04T00:00:00.000Z');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('a parent that rejects the pick snaps the picker back', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(<MaterialDatePicker value="2026-03-04" onChange={onChange} />);
    await act(() => picker(getByTestId).onDateSelected(new Date(Date.UTC(2026, 2, 10))));
    expect(onChange).toHaveBeenCalledWith('2026-03-10');
    expect(picker(getByTestId).initialDate).toBe('2026-03-04T00:00:00.000Z');
  });
});

describe('MaterialDatePicker chrome', () => {
  test('ignores a null pick and shows label and error', async () => {
    const onChange = jest.fn();
    const { getByTestId, getByText, getByRole } = await render(
      <MaterialDatePicker label="Nascimento" error="Obrigatório" value="2026-03-04" onChange={onChange} />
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
