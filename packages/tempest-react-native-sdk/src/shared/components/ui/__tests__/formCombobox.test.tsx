import { fireEvent, render } from '@testing-library/react-native';
import { useState } from 'react';
import { Platform } from 'react-native';

import { Combobox } from '../Combobox';
import { MultiSelect } from '../MultiSelect';

const CITIES = [
  { value: 'sp', label: 'São Paulo' },
  { value: 'rj', label: 'Rio de Janeiro' },
  { value: 'bh', label: 'Belo Horizonte', disabled: true },
];

function keyEvent(key: string, extra?: Record<string, unknown>) {
  const preventDefault = jest.fn();
  return { nativeEvent: { key, ...extra }, preventDefault };
}

function Multi({ maxItems }: { maxItems?: number }) {
  const [value, setValue] = useState<string[]>(['rj']);
  return (
    <MultiSelect
      label="Cidades"
      options={CITIES}
      value={value}
      onChange={setValue}
      maxItems={maxItems}
    />
  );
}

describe('Combobox (native)', () => {
  test('opens a sheet whose search filters accent-insensitively and picks', async () => {
    const onChange = jest.fn();
    const { getByRole, queryByRole, getByText } = await render(
      <Combobox label="Cidade" options={CITIES} value="rj" onChange={onChange} />
    );

    expect(getByRole('combobox', { name: 'Cidade' }).props.accessibilityValue).toMatchObject({
      text: 'Rio de Janeiro',
    });
    await fireEvent.press(getByRole('combobox'));
    await fireEvent.changeText(getByRole('searchbox', { name: 'Buscar em Cidade' }), 'sao');

    expect(queryByRole('option', { name: 'Rio de Janeiro' })).toBeNull();
    await fireEvent.press(getByRole('option', { name: 'São Paulo' }));
    expect(onChange).toHaveBeenCalledWith('sp');
    expect(queryByRole('searchbox')).toBeNull();
    expect(getByText('Rio de Janeiro')).toBeTruthy();
  });

  test('shows the empty message and honours a custom filter', async () => {
    const { getByRole, getByText, queryByText } = await render(
      <Combobox
        label="Cidade"
        options={CITIES}
        value=""
        onChange={jest.fn()}
        emptyMessage="Nada aqui"
        filter={(option, query) => option.value === query}
      />
    );

    expect(getByText('Selecione')).toBeTruthy();
    await fireEvent.press(getByRole('combobox'));
    await fireEvent.changeText(getByRole('searchbox'), 'xx');
    expect(getByText('Nada aqui')).toBeTruthy();
    await fireEvent.changeText(getByRole('searchbox'), 'rj');
    expect(queryByText('Nada aqui')).toBeNull();
    expect(getByRole('option', { name: 'Rio de Janeiro' })).toBeTruthy();
  });
});

describe('MultiSelect (native)', () => {
  test('toggles options in the sheet, which stays open, and renders chips', async () => {
    const { getByRole, getByText } = await render(<Multi />);

    expect(getByText('Rio de Janeiro')).toBeTruthy();
    await fireEvent.press(getByRole('combobox', { name: 'Cidades' }));
    await fireEvent.press(getByRole('option', { name: 'São Paulo' }));
    expect(getByRole('button', { name: 'Remover São Paulo' })).toBeTruthy();
    expect(getByRole('option', { name: 'São Paulo' }).props.accessibilityState).toMatchObject({
      selected: true,
    });

    await fireEvent.press(getByRole('option', { name: 'Rio de Janeiro' }));
    expect(() => getByRole('button', { name: 'Remover Rio de Janeiro' })).toThrow();
  });

  test('maxItems disables unselected options; chip remove and Backspace drop values', async () => {
    const { getByRole, queryByRole } = await render(<Multi maxItems={1} />);

    await fireEvent.press(getByRole('combobox'));
    const sp = getByRole('option', { name: 'São Paulo' });
    expect(sp.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(sp);
    expect(queryByRole('button', { name: 'Remover São Paulo' })).toBeNull();

    await fireEvent(getByRole('searchbox'), 'keyPress', keyEvent('Backspace'));
    expect(queryByRole('button', { name: 'Remover Rio de Janeiro' })).toBeNull();
    await fireEvent.press(getByRole('option', { name: 'São Paulo' }));
    await fireEvent.press(getByRole('button', { name: 'Remover São Paulo' }));
    expect(queryByRole('button', { name: /Remover/ })).toBeNull();
  });
});

describe('Combobox and MultiSelect (web keyboard)', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('Combobox input opens on focus, filters, navigates and commits with Enter', async () => {
    const onChange = jest.fn();
    const { getByRole, queryByRole } = await render(
      <Combobox label="Cidade" options={CITIES} value="" onChange={onChange} />
    );
    const input = () => getByRole('combobox', { name: 'Cidade' });

    await fireEvent(input(), 'focus');
    expect(input().props['aria-autocomplete']).toBe('list');
    await fireEvent.changeText(input(), 'r');
    expect(queryByRole('option', { name: 'São Paulo' })).toBeNull();

    const down = keyEvent('ArrowDown');
    await fireEvent(input(), 'keyPress', down);
    expect(down.preventDefault).toHaveBeenCalled();
    await fireEvent(input(), 'keyPress', keyEvent('ArrowUp'));
    const listId = input().props['aria-controls'];
    expect(input().props['aria-activedescendant']).toBe(`${listId}-option-0`);
    const enter = keyEvent('Enter');
    await fireEvent(input(), 'keyPress', enter);

    expect(enter.preventDefault).toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledWith('rj');
    expect(queryByRole('option')).toBeNull();
  });

  test('Escape closes the Combobox list and is not consumed when closed', async () => {
    const { getByRole, queryByRole } = await render(
      <Combobox label="Cidade" options={CITIES} value="sp" onChange={jest.fn()} />
    );
    const input = getByRole('combobox');

    expect(input.props.value).toBe('São Paulo');
    await fireEvent(input, 'focus');
    expect(getByRole('combobox').props.value).toBe('');
    const first = keyEvent('Escape');
    await fireEvent(getByRole('combobox'), 'keyPress', first);
    expect(first.preventDefault).toHaveBeenCalled();
    expect(queryByRole('option')).toBeNull();
    const second = keyEvent('Escape');
    await fireEvent(getByRole('combobox'), 'keyPress', second);
    expect(second.preventDefault).not.toHaveBeenCalled();
  });

  test('MultiSelect Enter toggles the active option and Backspace pops the last chip', async () => {
    const { getByRole, queryByRole } = await render(<Multi />);
    const input = () => getByRole('combobox', { name: 'Cidades' });

    await fireEvent(input(), 'focus');
    await fireEvent(input(), 'keyPress', keyEvent('Enter'));
    expect(getByRole('button', { name: 'Remover São Paulo' })).toBeTruthy();
    expect(queryByRole('option', { name: 'São Paulo' })).toBeTruthy();

    await fireEvent(input(), 'keyPress', keyEvent('Backspace'));
    expect(queryByRole('button', { name: 'Remover São Paulo' })).toBeNull();
    expect(getByRole('button', { name: 'Remover Rio de Janeiro' })).toBeTruthy();
  });

  test('Combobox ignores Enter during IME composition', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <Combobox label="Cidade" options={CITIES} value="" onChange={onChange} />
    );
    const input = getByRole('combobox', { name: 'Cidade' });

    await fireEvent(input, 'focus');
    const enter = keyEvent('Enter', { isComposing: true });
    await fireEvent(input, 'keyPress', enter);
    expect(onChange).not.toHaveBeenCalled();
    expect(enter.preventDefault).not.toHaveBeenCalled();
  });

  test('Home and End stay with the Combobox text cursor', async () => {
    const { getByRole } = await render(
      <Combobox label="Cidade" options={CITIES} value="" onChange={jest.fn()} />
    );
    const input = () => getByRole('combobox', { name: 'Cidade' });

    await fireEvent(input(), 'focus');
    await fireEvent(input(), 'keyPress', keyEvent('ArrowDown'));
    const activeBefore = input().props['aria-activedescendant'];

    const home = keyEvent('Home');
    await fireEvent(input(), 'keyPress', home);
    expect(home.preventDefault).not.toHaveBeenCalled();
    expect(input().props['aria-activedescendant']).toBe(activeBefore);

    const end = keyEvent('End');
    await fireEvent(input(), 'keyPress', end);
    expect(end.preventDefault).not.toHaveBeenCalled();
    expect(input().props['aria-activedescendant']).toBe(activeBefore);
  });

  test('MultiSelect at maxItems keeps the search query when Enter hits a disabled option', async () => {
    const { getByRole } = await render(<Multi maxItems={1} />);
    const input = () => getByRole('combobox', { name: 'Cidades' });

    await fireEvent(input(), 'focus');
    await fireEvent.changeText(input(), 'sao');
    await fireEvent(input(), 'keyPress', keyEvent('Enter'));
    expect(input().props.value).toBe('sao');
  });
});
