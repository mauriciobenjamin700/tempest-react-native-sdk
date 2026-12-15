import { fireEvent, render } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';

import { MaterialChipGroup } from '../components/MaterialChipGroup';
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
