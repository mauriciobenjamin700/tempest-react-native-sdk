import { act, fireEvent, render, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Platform, View } from 'react-native';

import { Combobox } from '../Combobox';
import { PICKER_BLUR_CLOSE_DELAY } from '../internal/picker/usePickerState';
import { MultiSelect } from '../MultiSelect';
import { Select } from '../Select';

jest.mock('../internal/picker/PickerPortal', () => {
  const { View: MockView } = jest.requireActual('react-native');
  return {
    PickerPortal: ({ children }: { children: ReactNode }) => (
      <MockView testID="picker-portal">{children}</MockView>
    ),
  };
});

const CITIES = [
  { value: 'sp', label: 'São Paulo' },
  { value: 'rj', label: 'Rio de Janeiro' },
];

const originalOS = Platform.OS;

beforeEach(() => {
  jest.useFakeTimers();
  Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
});

afterEach(() => {
  jest.useRealTimers();
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
});

function listBox(container: Awaited<ReturnType<typeof render>>['container']) {
  const [list] = container.queryAll((node) => typeof node.props.onMouseDown === 'function');
  if (!list) {
    throw new Error('missing web list');
  }
  return list;
}

async function pastCloseDelay() {
  await act(async () => {
    jest.advanceTimersByTime(PICKER_BLUR_CLOSE_DELAY + 50);
  });
}

describe('web picker list press', () => {
  test('a mousedown on the list around the empty message keeps focus and the list open', async () => {
    const { container, getByRole, getByText } = await render(
      <Combobox label="Cidade" options={CITIES} value="" onChange={jest.fn()} />
    );

    await fireEvent(getByRole('combobox'), 'focus');
    await fireEvent.changeText(getByRole('combobox'), 'xyz');
    await fireEvent(getByRole('combobox'), 'blur');
    const down = { preventDefault: jest.fn() };
    await fireEvent(listBox(container), 'mouseDown', down);
    expect(down.preventDefault).toHaveBeenCalled();
    await pastCloseDelay();

    expect(getByText('Nenhuma opção encontrada')).toBeTruthy();
  });

  test('a mousedown on a long list (scrollbar) cancels a blur close already scheduled', async () => {
    const many = Array.from({ length: 12 }, (_, index) => ({
      value: `v${index}`,
      label: `Opção ${index}`,
    }));
    const { container, getByRole } = await render(
      <MultiSelect label="Itens" options={many} value={[]} onChange={jest.fn()} />
    );

    await fireEvent(getByRole('combobox'), 'focus');
    await fireEvent(getByRole('combobox'), 'blur');
    await fireEvent(listBox(container), 'mouseDown', { preventDefault: jest.fn() });
    await pastCloseDelay();

    expect(getByRole('option', { name: 'Opção 11' })).toBeTruthy();
  });

  test('options are not Tab stops on web (tabIndex -1)', async () => {
    const { getByRole, getAllByRole } = await render(
      <Select label="Cidade" options={CITIES} onChange={jest.fn()} />
    );

    await fireEvent.press(getByRole('combobox'));

    for (const option of getAllByRole('option')) {
      expect(option.props.tabIndex).toBe(-1);
    }
  });
});

describe('web picker portal', () => {
  test('Combobox and MultiSelect render the list in the portal by default', async () => {
    const { getByRole, getByTestId, unmount } = await render(
      <View>
        <Combobox label="Cidade" options={CITIES} value="" onChange={jest.fn()} />
      </View>
    );

    await fireEvent(getByRole('combobox'), 'focus');
    expect(within(getByTestId('picker-portal')).getByRole('option', { name: 'São Paulo' })).toBeTruthy();
    await unmount();

    const multi = await render(
      <MultiSelect label="Cidades" options={CITIES} value={[]} onChange={jest.fn()} />
    );
    await fireEvent(multi.getByRole('combobox'), 'focus');
    expect(multi.getByTestId('picker-portal')).toBeTruthy();
  });

  test('portal={false} keeps the list in flow', async () => {
    const { getByRole, queryByTestId } = await render(
      <Combobox label="Cidade" options={CITIES} value="" onChange={jest.fn()} portal={false} />
    );

    await fireEvent(getByRole('combobox'), 'focus');
    expect(getByRole('option', { name: 'São Paulo' })).toBeTruthy();
    expect(queryByTestId('picker-portal')).toBeNull();
  });

  test('a chip Select inside a row is portalled', async () => {
    const { getByRole, getByTestId } = await render(
      <View>
        <Select variant="chip" aria-label="Idioma" options={CITIES} onChange={jest.fn()} />
        <View />
      </View>
    );

    await fireEvent.press(getByRole('combobox'));
    expect(within(getByTestId('picker-portal')).getAllByRole('option')).toHaveLength(2);
  });
});
