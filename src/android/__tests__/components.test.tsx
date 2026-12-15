import { act, fireEvent, render } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';

import { MaterialChipGroup } from '../components/MaterialChipGroup';
import { MaterialDatePicker } from '../components/MaterialDatePicker';
import { MaterialFloatingActionButton } from '../components/MaterialFloatingActionButton';

jest.mock('@expo/ui/jetpack-compose', () => jest.requireActual('../__mocks__/jetpackCompose'));

const originalOS = Platform.OS;
const globals = globalThis as unknown as { __DEV__: boolean };

function setOS(os: string): void {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

beforeEach(() => setOS('android'));
afterEach(() => {
  setOS(originalOS);
  globals.__DEV__ = true;
});

describe('MaterialDatePicker', () => {
  test('passes the value as local midnight and emits YYYY-MM-DD from the UTC pick', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <MaterialDatePicker value="2026-03-04" onChange={onChange} min="2026-01-01" />
    );
    const picker = getByTestId('compose-date-picker');
    expect(new Date(picker.props.initialDate).getDate()).toBe(4);
    expect(picker.props.displayedComponents).toBe('date');
    expect(picker.props.selectableDates.start.getFullYear()).toBe(2026);

    await act(() => picker.props.onDateSelected(new Date(Date.UTC(2026, 4, 9))));
    expect(onChange).toHaveBeenCalledWith('2026-05-09');
  });

  test('time mode uses the hour/minute picker and emits HH:mm', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <MaterialDatePicker mode="time" value="08:30" onChange={onChange} is24Hour />
    );
    const picker = getByTestId('compose-date-picker');
    expect(picker.props.displayedComponents).toBe('hourAndMinute');
    expect(new Date(picker.props.initialDate).getHours()).toBe(8);

    const picked = new Date();
    picked.setHours(14, 5, 0, 0);
    await act(() => picker.props.onDateSelected(picked));
    expect(onChange).toHaveBeenCalledWith('14:05');
  });

  test('re-seeds the picker when the parent changes value, not after its own pick', async () => {
    const onChange = jest.fn();
    const { getByTestId, rerender } = await render(
      <MaterialDatePicker value="2026-03-04" onChange={onChange} />
    );
    await act(() => getByTestId('compose-date-picker').props.onDateSelected(new Date(Date.UTC(2026, 2, 10))));
    await rerender(<MaterialDatePicker value="2026-03-10" onChange={onChange} />);
    expect(new Date(getByTestId('compose-date-picker').props.initialDate).getDate()).toBe(4);

    await rerender(<MaterialDatePicker value="2027-01-02" onChange={onChange} />);
    expect(new Date(getByTestId('compose-date-picker').props.initialDate).getFullYear()).toBe(2027);
  });

  test('ignores incomplete input and shows label and error', async () => {
    const onChange = jest.fn();
    const { getByTestId, getByText, getByRole } = await render(
      <MaterialDatePicker label="Nascimento" error="Obrigatório" value="" onChange={onChange} />
    );
    await act(() => getByTestId('compose-date-picker').props.onDateSelected(null));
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

describe('MaterialChipGroup', () => {
  const options = [
    { value: 'a', label: 'Água' },
    { value: 'b', label: 'Fogo' },
  ];

  test('single mode selects and clears a chip (uncontrolled)', async () => {
    const onValueChange = jest.fn();
    const { getAllByTestId, getByText } = await render(
      <MaterialChipGroup options={options} onValueChange={onValueChange} />
    );
    expect(getByText('Água')).toBeTruthy();
    await fireEvent(getAllByTestId('compose-filter-chip')[1], 'click');
    expect(onValueChange).toHaveBeenLastCalledWith('b');
    expect(getAllByTestId('compose-filter-chip')[1].props.selected).toBe(true);

    await fireEvent(getAllByTestId('compose-filter-chip')[1], 'click');
    expect(onValueChange).toHaveBeenLastCalledWith('');
    expect(getAllByTestId('compose-filter-chip')[1].props.selected).toBe(false);
  });

  test('multiple mode is controlled by value', async () => {
    const onValueChange = jest.fn();
    const { getAllByTestId } = await render(
      <MaterialChipGroup type="multiple" options={options} value={['a']} onValueChange={onValueChange} />
    );
    await fireEvent(getAllByTestId('compose-filter-chip')[1], 'click');
    expect(onValueChange).toHaveBeenCalledWith(['a', 'b']);
    expect(getAllByTestId('compose-filter-chip')[1].props.selected).toBe(false);
  });

  test('disables every chip when disabled', async () => {
    const { getAllByTestId } = await render(
      <MaterialChipGroup options={options} disabled defaultValue="a" />
    );
    const chips = getAllByTestId('compose-filter-chip');
    expect(chips.map((chip) => chip.props.enabled)).toEqual([false, false]);
    expect(chips[0].props.selected).toBe(true);
  });
});

describe('MaterialFloatingActionButton', () => {
  test('extended FAB is a button named by its label and fires onPress', async () => {
    const onPress = jest.fn();
    const { getByRole, getByText } = await render(
      <MaterialFloatingActionButton icon={<Text>+</Text>} label="Novo" onPress={onPress} />
    );
    expect(getByText('Novo')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Novo' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('disabled FAB ignores presses', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <MaterialFloatingActionButton
        icon={<Text>+</Text>}
        accessibilityLabel="Adicionar"
        disabled
        onPress={onPress}
      />
    );
    const button = getByRole('button', { name: 'Adicionar' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  test('renders nothing on iOS in production', async () => {
    setOS('ios');
    globals.__DEV__ = false;
    const { toJSON } = await render(<MaterialFloatingActionButton icon={<Text>+</Text>} />);
    expect(toJSON()).toBeNull();
  });
});
