import { fireEvent, render } from '@testing-library/react-native';
import { useState } from 'react';
import { Platform } from 'react-native';

import { Select } from '../Select';
import { withAllOption, withEmptyOption } from '../Select/options';

const OPTIONS = [
  { value: 'a', label: 'Alfa' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gama', disabled: true },
];

function keyEvent(key: string) {
  const preventDefault = jest.fn();
  return { event: { nativeEvent: { key }, preventDefault }, preventDefault };
}

describe('Select (native)', () => {
  test('opens the sheet, picks an option and shows its label (uncontrolled)', async () => {
    const onChange = jest.fn();
    const { getByRole, queryByRole, getByText } = await render(
      <Select label="Letra" placeholder="Escolha" options={OPTIONS} onChange={onChange} />
    );

    const trigger = getByRole('combobox', { name: 'Letra' });
    expect(getByText('Escolha')).toBeTruthy();
    expect(trigger.props.accessibilityState).toMatchObject({ expanded: false });

    await fireEvent.press(trigger);
    expect(getByRole('combobox').props.accessibilityState).toMatchObject({ expanded: true });
    await fireEvent.press(getByRole('option', { name: 'Beta' }));

    expect(onChange).toHaveBeenCalledWith('b');
    expect(queryByRole('option', { name: 'Beta' })).toBeNull();
    expect(getByText('Beta')).toBeTruthy();
  });

  test('without placeholder an uncontrolled select starts on the first option', async () => {
    const { getByRole } = await render(<Select aria-label="Letra" options={OPTIONS} />);
    expect(getByRole('combobox').props.accessibilityValue).toEqual({ text: 'Alfa' });
  });

  test('options loaded after mount show their first entry when uncontrolled', async () => {
    const { getByRole, rerender } = await render(<Select aria-label="Letra" options={[]} />);
    expect(getByRole('combobox').props.accessibilityValue?.text).toBeFalsy();

    await rerender(<Select aria-label="Letra" options={OPTIONS} />);
    expect(getByRole('combobox').props.accessibilityValue).toEqual({ text: 'Alfa' });
  });

  test('uncontrolled select with withAllOption(withEmptyOption(...)) keeps empty option when chosen', async () => {
    const { getByRole } = await render(
      <Select
        aria-label="Letra"
        options={withAllOption(withEmptyOption([{ value: 'a', label: 'Alfa' }]))}
      />
    );

    await fireEvent.press(getByRole('combobox'));
    await fireEvent.press(getByRole('option', { name: '— Não definido —' }));
    expect(getByRole('combobox').props.accessibilityValue).toEqual({ text: '— Não definido —' });
  });

  test('the placeholder wins over an empty entry while the value is empty', async () => {
    const { getByText } = await render(
      <Select
        label="Letra"
        placeholder="Escolha"
        options={withEmptyOption([{ value: 'a', label: 'Alfa' }])}
      />
    );
    expect(getByText('Escolha')).toBeTruthy();
  });

  test('controlled value wins until the parent updates it; numbers come back as strings', async () => {
    const onChange = jest.fn();
    const { getByRole, getByText } = await render(
      <Select
        label="Nota"
        value={1}
        onChange={onChange}
        options={[
          { value: 1, label: 'Um' },
          { value: 2, label: 'Dois' },
        ]}
      />
    );

    await fireEvent.press(getByRole('combobox'));
    await fireEvent.press(getByRole('option', { name: 'Dois' }));

    expect(onChange).toHaveBeenCalledWith('2');
    expect(getByText('Um')).toBeTruthy();
  });

  test('picking the current value does not fire onChange', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <Select label="Letra" defaultValue="a" options={OPTIONS} onChange={onChange} />
    );

    await fireEvent.press(getByRole('combobox'));
    expect(getByRole('option', { name: 'Alfa' }).props.accessibilityState).toMatchObject({
      selected: true,
    });
    await fireEvent.press(getByRole('option', { name: 'Alfa' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  test('clearable lists the placeholder first and goes back to empty', async () => {
    function Optional() {
      const [value, setValue] = useState('b');
      return (
        <Select
          label="Convênio"
          placeholder="Nenhum"
          clearable
          options={OPTIONS}
          value={value}
          onChange={setValue}
        />
      );
    }
    const { getByRole, getAllByRole } = await render(<Optional />);

    await fireEvent.press(getByRole('combobox'));
    expect(getAllByRole('option').map((node) => node.props.accessibilityLabel)).toEqual([
      'Nenhum',
      'Alfa',
      'Beta',
      'Gama',
    ]);
    await fireEvent.press(getByRole('option', { name: 'Nenhum' }));
    expect(getByRole('combobox').props.accessibilityValue?.text).toBeUndefined();
  });

  test('disabled options cannot be picked and a disabled select does not open', async () => {
    const onChange = jest.fn();
    const { getByRole, queryByRole, rerender } = await render(
      <Select label="Letra" options={OPTIONS} onChange={onChange} />
    );

    await fireEvent.press(getByRole('combobox'));
    await fireEvent.press(getByRole('option', { name: 'Gama' }));
    expect(onChange).not.toHaveBeenCalled();

    await rerender(<Select label="Letra" options={OPTIONS} onChange={onChange} disabled />);
    await fireEvent.press(getByRole('button', { name: 'Fechar' }));
    await fireEvent.press(getByRole('combobox'));
    expect(queryByRole('option')).toBeNull();
  });

  test('field variant shows required marker and error; chip variant has no label', async () => {
    const { getByText, getByRole, rerender, queryByText } = await render(
      <Select label="Estado" required error="Escolha um estado" options={OPTIONS} />
    );
    expect(getByText('*')).toBeTruthy();
    expect(getByText('Escolha um estado').props.accessibilityRole).toBe('alert');
    expect(getByRole('combobox').props.accessibilityHint).toBe('Escolha um estado');

    await rerender(<Select variant="chip" aria-label="Idioma" options={OPTIONS} />);
    expect(getByRole('combobox', { name: 'Idioma' })).toBeTruthy();
    expect(queryByText('Estado')).toBeNull();
  });

  test('caretIcon replaces the chevron', async () => {
    const { getByText } = await render(
      <Select variant="bare" aria-label="Status" caretIcon="v" options={OPTIONS} />
    );
    expect(getByText('v', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('Select (web keyboard)', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('arrows open and move, Enter picks and swallows the next press', async () => {
    const onChange = jest.fn();
    const { getByRole, queryByRole } = await render(
      <Select aria-label="Letra" placeholder="Escolha" options={OPTIONS} onChange={onChange} />
    );
    const trigger = () => getByRole('combobox');

    const down = keyEvent('ArrowDown');
    await fireEvent(trigger(), 'keyDown', down.event);
    expect(down.preventDefault).toHaveBeenCalled();
    expect(trigger().props.accessibilityState).toMatchObject({ expanded: true });
    const listId = trigger().props['aria-controls'];
    expect(trigger().props['aria-activedescendant']).toBe(`${listId}-option-0`);

    await fireEvent(trigger(), 'keyDown', keyEvent('ArrowDown').event);
    expect(trigger().props['aria-activedescendant']).toBe(`${listId}-option-1`);

    await fireEvent(trigger(), 'keyDown', keyEvent('Enter').event);
    expect(onChange).toHaveBeenCalledWith('b');
    expect(queryByRole('option')).toBeNull();

    await fireEvent.press(trigger());
    expect(queryByRole('option')).toBeNull();
    await fireEvent.press(trigger());
    expect(queryByRole('option', { name: 'Beta' })).toBeTruthy();
  });

  test('Space opens, End jumps, Escape closes without choosing', async () => {
    const onChange = jest.fn();
    const { getByRole, queryByRole } = await render(
      <Select aria-label="Letra" options={OPTIONS} onChange={onChange} />
    );
    const trigger = () => getByRole('combobox');

    const space = keyEvent(' ');
    await fireEvent(trigger(), 'keyDown', space.event);
    expect(space.preventDefault).toHaveBeenCalled();
    await fireEvent(trigger(), 'keyDown', keyEvent('End').event);
    expect(trigger().props['aria-activedescendant']).toMatch(/-option-2$/);

    await fireEvent(trigger(), 'keyDown', keyEvent('Escape').event);
    expect(queryByRole('option')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  test('blur closes the list after the grace delay', async () => {
    jest.useFakeTimers();
    try {
      const { getByRole, queryByRole } = await render(
        <Select aria-label="Letra" options={OPTIONS} />
      );
      await fireEvent.press(getByRole('combobox'));
      await fireEvent(getByRole('combobox'), 'blur');
      expect(queryByRole('option', { name: 'Alfa' })).toBeTruthy();
      await jest.runAllTimersAsync();
      expect(queryByRole('option')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  test('does not set aria-activedescendant when opened with no options', async () => {
    const { getByRole } = await render(<Select aria-label="Letra" options={[]} />);

    await fireEvent.press(getByRole('combobox'));
    expect(getByRole('combobox').props['aria-activedescendant']).toBeUndefined();
  });
});
