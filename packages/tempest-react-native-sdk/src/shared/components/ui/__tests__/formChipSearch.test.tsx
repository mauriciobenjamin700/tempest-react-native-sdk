import { fireEvent, render } from '@testing-library/react-native';
import { type ComponentRef, createRef, useState } from 'react';
import { Platform, TextInput } from 'react-native';

import { ChipInput } from '../ChipInput';
import { appendChips, splitDraft } from '../ChipInput/chipDraft';
import { PICKER_MESSAGES } from '../internal/picker/messages';
import { SearchBar } from '../SearchBar';

function keyEvent(key: string, extra?: Record<string, unknown>) {
  const preventDefault = jest.fn();
  return { nativeEvent: { key, ...extra }, preventDefault };
}

function Chips({ normalize, commitKeys }: { normalize?: boolean; commitKeys?: string[] }) {
  const [value, setValue] = useState<string[]>(['react']);
  return (
    <ChipInput
      label="Tags"
      value={value}
      onChange={setValue}
      normalize={normalize}
      commitKeys={commitKeys}
      helperText="Separe por vírgula"
    />
  );
}

describe('ChipInput', () => {
  test('Enter (submit) commits a normalized chip and dedupes', async () => {
    const { getByLabelText, getByRole, queryAllByRole } = await render(<Chips />);
    const input = getByLabelText('Tags');

    await fireEvent.changeText(input, '  TypeScript ');
    await fireEvent(input, 'submitEditing');
    expect(getByRole('button', { name: 'Remover typescript' })).toBeTruthy();
    expect(getByLabelText('Tags').props.value).toBe('');

    await fireEvent.changeText(getByLabelText('Tags'), 'React');
    await fireEvent(getByLabelText('Tags'), 'submitEditing');
    expect(queryAllByRole('button', { name: 'Remover react' })).toHaveLength(1);
    expect(getByLabelText('Tags').props.accessibilityHint).toBe('Separe por vírgula');
  });

  test('a typed or pasted comma commits, keeping the rest as draft', async () => {
    const { getByLabelText, getByRole } = await render(<Chips normalize={false} />);

    await fireEvent.changeText(getByLabelText('Tags'), 'Vue, Svelte,Sol');
    expect(getByRole('button', { name: 'Remover Vue' })).toBeTruthy();
    expect(getByRole('button', { name: 'Remover Svelte' })).toBeTruthy();
    expect(getByLabelText('Tags').props.value).toBe('Sol');
  });

  test('Backspace on an empty draft removes the last chip; blur commits; remove button works', async () => {
    const { getByLabelText, getByRole, queryByRole } = await render(<Chips />);

    await fireEvent(getByLabelText('Tags'), 'keyPress', keyEvent('Backspace'));
    expect(queryByRole('button', { name: 'Remover react' })).toBeNull();

    await fireEvent.changeText(getByLabelText('Tags'), 'go');
    await fireEvent(getByLabelText('Tags'), 'blur');
    await fireEvent.press(getByRole('button', { name: 'Remover go' }));
    expect(queryByRole('button', { name: /Remover/ })).toBeNull();
  });

  test('without Enter in commitKeys, submit does not commit', async () => {
    const { getByLabelText, queryByRole } = await render(<Chips commitKeys={[';']} />);
    await fireEvent.changeText(getByLabelText('Tags'), 'rust');
    await fireEvent(getByLabelText('Tags'), 'submitEditing');
    expect(queryByRole('button', { name: 'Remover rust' })).toBeNull();
  });

  test('on web, Enter and Tab key presses commit and are consumed', async () => {
    const originalOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    try {
      const { getByLabelText, getByRole } = await render(<Chips />);
      await fireEvent.changeText(getByLabelText('Tags'), 'Deno');
      const tab = keyEvent('Tab');
      await fireEvent(getByLabelText('Tags'), 'keyPress', tab);
      expect(tab.preventDefault).toHaveBeenCalled();
      expect(getByRole('button', { name: 'Remover deno' })).toBeTruthy();
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    }
  });

  test('on web, empty Tab, Shift+Tab, and composing Enter are not consumed', async () => {
    const originalOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    try {
      const { getByLabelText, queryByRole } = await render(<Chips />);
      const input = getByLabelText('Tags');

      const emptyTab = keyEvent('Tab');
      await fireEvent(input, 'keyPress', emptyTab);
      expect(emptyTab.preventDefault).not.toHaveBeenCalled();

      await fireEvent.changeText(input, 'Deno');
      const shiftTab = keyEvent('Tab', { shiftKey: true });
      await fireEvent(input, 'keyPress', shiftTab);
      expect(shiftTab.preventDefault).not.toHaveBeenCalled();

      await fireEvent.changeText(input, 'Bun');
      const composingEnter = keyEvent('Enter', { isComposing: true });
      await fireEvent(input, 'keyPress', composingEnter);
      expect(composingEnter.preventDefault).not.toHaveBeenCalled();
      expect(queryByRole('button', { name: 'Remover bun' })).toBeNull();
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    }
  });

  test('on native, responderRelease on the ChipInput field focuses the input', async () => {
    const focusSpy = jest.spyOn(TextInput.prototype, 'focus');
    try {
      const { getByTestId } = await render(
        <ChipInput testID="chips-field" label="Tags" value={['react']} onChange={jest.fn()} />
      );
      await fireEvent(getByTestId('chips-field'), 'responderRelease');
      expect(focusSpy).toHaveBeenCalled();
    } finally {
      focusSpy.mockRestore();
    }
  });
});

describe('SearchBar', () => {
  test('without placeholder or label the search box is named from the messages', async () => {
    const { getByRole } = await render(<SearchBar value="" onChange={jest.fn()} />);
    expect(PICKER_MESSAGES.searchBarLabel).toBe('Buscar');
    expect(getByRole('searchbox').props.accessibilityLabel).toBe(PICKER_MESSAGES.searchBarLabel);
  });

  test('reports typing and clears with the clear button', async () => {
    function Search({ onClear }: { onClear: () => void }) {
      const [query, setQuery] = useState('');
      return <SearchBar value={query} onChange={setQuery} onClear={onClear} />;
    }
    const onClear = jest.fn();
    const { getByRole, queryByRole } = await render(<Search onClear={onClear} />);

    expect(getByRole('searchbox').props.placeholder).toBe('Buscar...');
    expect(queryByRole('button', { name: 'Limpar busca' })).toBeNull();
    await fireEvent.changeText(getByRole('searchbox'), 'joão');
    expect(getByRole('searchbox').props.value).toBe('joão');

    await fireEvent.press(getByRole('button', { name: 'Limpar busca' }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(getByRole('searchbox').props.value).toBe('');
    expect(queryByRole('button', { name: 'Limpar busca' })).toBeNull();
  });

  test('forwards the ref and TextInput props', async () => {
    const ref = createRef<ComponentRef<typeof TextInput>>();
    const onSubmitEditing = jest.fn();
    const { getByRole } = await render(
      <SearchBar
        ref={ref}
        value="x"
        onChange={jest.fn()}
        placeholder="Procurar"
        onSubmitEditing={onSubmitEditing}
        fullWidth
      />
    );

    expect(ref.current).not.toBeNull();
    await fireEvent(getByRole('searchbox', { name: 'Procurar' }), 'submitEditing');
    expect(onSubmitEditing).toHaveBeenCalled();
  });

  test('hides the clear button when editable is false', async () => {
    const { queryByRole } = await render(
      <SearchBar value="x" onChange={jest.fn()} editable={false} />
    );
    expect(queryByRole('button', { name: 'Limpar busca' })).toBeNull();
  });
});

describe('ChipInput draft helpers', () => {
  test('splitDraft splits on one-character commit keys only', () => {
    expect(splitDraft('a, b,c', ['Enter', ','])).toEqual({ commit: ['a', ' b'], rest: 'c' });
    expect(splitDraft('abc', ['Enter', 'Tab'])).toEqual({ commit: [], rest: 'abc' });
  });

  test('appendChips trims, lowercases, skips empties and duplicates', () => {
    expect(appendChips(['react'], [' React ', '', 'Vue', 'vue'], true)).toEqual(['react', 'vue']);
    expect(appendChips([], ['Vue'], false)).toEqual(['Vue']);
    const same = ['a'];
    expect(appendChips(same, ['a', ' '], true)).toBe(same);
  });
});
