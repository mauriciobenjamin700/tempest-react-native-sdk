import { act, fireEvent, render, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Platform, View } from 'react-native';

import { Combobox } from '../Combobox';
import { ChipInput } from '../ChipInput';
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

  test('focusing back before the blur delay cancels the scheduled close', async () => {
    const { getByRole } = await render(
      <Combobox label="Cidade" options={CITIES} value="" onChange={jest.fn()} />
    );
    const input = () => getByRole('combobox', { name: 'Cidade' });

    await fireEvent(input(), 'focus');
    await fireEvent(input(), 'blur');
    await fireEvent(input(), 'focus');
    await pastCloseDelay();

    expect(getByRole('option', { name: 'São Paulo' })).toBeTruthy();
  });

  test('hovering an option is ignored during the keyboard scroll guard and works after 200 ms', async () => {
    const { getByRole } = await render(
      <Combobox label="Cidade" options={CITIES} value="" onChange={jest.fn()} />
    );
    const input = () => getByRole('combobox', { name: 'Cidade' });

    await fireEvent(input(), 'focus');
    await fireEvent(input(), 'keyPress', {
      nativeEvent: { key: 'ArrowDown' },
      preventDefault: jest.fn(),
    });
    const listId = input().props['aria-controls'];
    expect(input().props['aria-activedescendant']).toBe(`${listId}-option-1`);

    await fireEvent(getByRole('option', { name: 'São Paulo' }), 'hoverIn');
    expect(input().props['aria-activedescendant']).toBe(`${listId}-option-1`);

    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    await fireEvent(getByRole('option', { name: 'São Paulo' }), 'hoverIn');
    expect(input().props['aria-activedescendant']).toBe(`${listId}-option-0`);
  });

  test('mouseDown on a focused-but-closed Combobox field reopens the list; button target does not', async () => {
    const { getByRole, getByTestId, queryByRole } = await render(
      <Combobox testID="combo-field" label="Cidade" options={CITIES} value="" onChange={jest.fn()} />
    );

    await fireEvent(getByRole('combobox'), 'focus');
    await fireEvent.press(getByRole('option', { name: 'São Paulo' }));
    expect(queryByRole('option')).toBeNull();

    const buttonDown = {
      preventDefault: jest.fn(),
      target: { closest: (sel: string) => (sel.includes('button') ? {} : null) },
    };
    await fireEvent(getByTestId('combo-field'), 'mouseDown', buttonDown);
    expect(buttonDown.preventDefault).toHaveBeenCalled();
    expect(queryByRole('option')).toBeNull();

    const fieldDown = { preventDefault: jest.fn(), target: { closest: () => null } };
    await fireEvent(getByTestId('combo-field'), 'mouseDown', fieldDown);
    expect(fieldDown.preventDefault).toHaveBeenCalled();
    expect(getByRole('option', { name: 'São Paulo' })).toBeTruthy();
  });

  test('responderRelease on native MultiSelect field opens the sheet', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const { getByRole, getByTestId } = await render(
      <MultiSelect testID="multi-field" label="Cidades" options={CITIES} value={[]} onChange={jest.fn()} />
    );

    await fireEvent(getByTestId('multi-field'), 'responderRelease');
    expect(getByRole('option', { name: 'São Paulo' })).toBeTruthy();
  });
});

describe('web field semantics', () => {
  test('links helperText and error to the control via aria-describedby and omits it when absent', async () => {
    const cases = [
      (props: { helperText?: string; error?: string }) => (
        <Select label="Cidade" options={CITIES} {...props} />
      ),
      (props: { helperText?: string; error?: string }) => (
        <Combobox label="Cidade" options={CITIES} value="" onChange={jest.fn()} {...props} />
      ),
      (props: { helperText?: string; error?: string }) => (
        <MultiSelect label="Cidade" options={CITIES} value={[]} onChange={jest.fn()} {...props} />
      ),
      (props: { helperText?: string; error?: string }) => (
        <ChipInput label="Cidade" value={[]} onChange={jest.fn()} {...props} />
      ),
    ];

    for (const renderField of cases) {
      const helper = await render(renderField({ helperText: 'Ajuda' }));
      const helperControl = helper.getByLabelText('Cidade');
      expect(helperControl.props['aria-describedby']).toBeDefined();
      expect(helperControl.props['aria-describedby']).toBe(helper.getByText('Ajuda').props.nativeID);
      await helper.unmount();

      const err = await render(renderField({ helperText: 'Ajuda', error: 'Obrigatório' }));
      const errControl = err.getByLabelText('Cidade');
      expect(errControl.props['aria-describedby']).toBeDefined();
      expect(errControl.props['aria-describedby']).toBe(
        err.getByText('Obrigatório').props.nativeID
      );
      await err.unmount();

      const plain = await render(renderField({}));
      expect(plain.getByLabelText('Cidade').props['aria-describedby']).toBeUndefined();
      await plain.unmount();
    }
  });

  test('sets aria-required on Select and aria-disabled on disabled inputs', async () => {
    const select = await render(<Select label="Cidade" options={CITIES} required />);
    expect(select.getByRole('combobox').props['aria-required']).toBe(true);
    await select.unmount();

    const combo = await render(
      <Combobox label="Cidade" options={CITIES} value="" onChange={jest.fn()} disabled />
    );
    expect(combo.getByRole('combobox').props['aria-disabled']).toBe(true);
    await combo.unmount();

    const multi = await render(
      <MultiSelect label="Cidade" options={CITIES} value={[]} onChange={jest.fn()} disabled />
    );
    expect(multi.getByRole('combobox').props['aria-disabled']).toBe(true);
    await multi.unmount();

    const chips = await render(<ChipInput label="Tags" value={[]} onChange={jest.fn()} disabled />);
    expect(chips.getByLabelText('Tags').props['aria-disabled']).toBe(true);
  });
});
