import { act, fireEvent, render } from '@testing-library/react-native';
import { useState } from 'react';
import { DeviceEventEmitter, Platform, StyleSheet, TextInput } from 'react-native';

import { Combobox } from '../Combobox';
import { PICKER_BLUR_CLOSE_DELAY } from '../internal/picker/usePickerState';
import { MultiSelect } from '../MultiSelect';
import { Select } from '../Select';

const CITIES = [
  { value: 'sp', label: 'São Paulo' },
  { value: 'rj', label: 'Rio de Janeiro' },
];

function listBox(container: Awaited<ReturnType<typeof render>>['container']) {
  const [list] = container.queryAll((node) => typeof node.props.onMouseDown === 'function');
  if (!list) {
    throw new Error('missing web list');
  }
  return list;
}

function mouseDown() {
  return { preventDefault: jest.fn() };
}

function keyEvent(key: string) {
  return { nativeEvent: { key }, preventDefault: jest.fn() };
}

function Multi({ onChange }: { onChange?: (next: string[]) => void }) {
  const [value, setValue] = useState<string[]>([]);
  return (
    <MultiSelect
      label="Cidades"
      options={CITIES}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

let focusSpy: jest.SpyInstance;

beforeEach(() => {
  focusSpy = jest.spyOn(TextInput.prototype, 'focus');
});

afterEach(() => {
  focusSpy.mockRestore();
});

describe('picker sheet (native)', () => {
  test('the sheet is padded above the keyboard and the modal fades', async () => {
    const { getByRole, getByLabelText, container } = await render(
      <Combobox label="Cidade" options={CITIES} value="" onChange={jest.fn()} />
    );

    await fireEvent.press(getByRole('combobox'));
    const modal = container.queryAll((node) => node.props.animationType !== undefined);
    expect(modal[0]?.props.animationType).toBe('fade');
    const avoider = getByLabelText('Fechar lista', { includeHiddenElements: true }).parent;
    if (!avoider) {
      throw new Error('missing sheet root');
    }
    await fireEvent(avoider, 'layout', {
      persist: () => undefined,
      nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 800 } },
    });
    await act(async () => {
      DeviceEventEmitter.emit('keyboardWillShow', {
        duration: 0,
        endCoordinates: { screenX: 0, screenY: 500, width: 400, height: 300 },
      });
    });
    expect(StyleSheet.flatten(avoider.props.style).paddingBottom).toBe(300);
  });

  test('Return in the search box picks the first match through submit, not keyPress', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(<Multi onChange={onChange} />);

    await fireEvent.press(getByRole('combobox'));
    const search = getByRole('searchbox');
    expect(search.props.submitBehavior).toBe('submit');
    await fireEvent.changeText(search, 'rio');
    await fireEvent(getByRole('searchbox'), 'keyPress', keyEvent('Enter'));
    expect(onChange).not.toHaveBeenCalled();
    await fireEvent(getByRole('searchbox'), 'submitEditing');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(['rj']);
  });

  test('tapping an option in the MultiSelect sheet does not refocus the search box', async () => {
    const { getByRole } = await render(<Multi />);

    await fireEvent.press(getByRole('combobox'));
    focusSpy.mockClear();
    await fireEvent.press(getByRole('option', { name: 'São Paulo' }));
    expect(getByRole('button', { name: 'Remover São Paulo' })).toBeTruthy();
    expect(focusSpy).not.toHaveBeenCalled();
  });
});

describe('pickers (web mouse)', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    jest.useFakeTimers();
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
  });

  afterEach(() => {
    jest.useRealTimers();
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  async function pastCloseDelay() {
    await act(async () => {
      jest.advanceTimersByTime(PICKER_BLUR_CLOSE_DELAY + 50);
    });
  }

  test('Combobox: blur, mouseDown, delay, press commits and focus returns to the input', async () => {
    const onChange = jest.fn();
    const { container, getByRole, queryByRole } = await render(
      <Combobox label="Cidade" options={CITIES} value="" onChange={onChange} />
    );

    await fireEvent(getByRole('combobox'), 'focus');
    await fireEvent(getByRole('combobox'), 'blur');
    await fireEvent(listBox(container), 'mouseDown', mouseDown());
    await pastCloseDelay();
    focusSpy.mockClear();
    await fireEvent.press(getByRole('option', { name: 'Rio de Janeiro' }));

    expect(onChange).toHaveBeenCalledWith('rj');
    expect(queryByRole('option')).toBeNull();
    expect(focusSpy).toHaveBeenCalled();
  });

  test('MultiSelect: the mouse pick toggles and keeps the list open', async () => {
    const onChange = jest.fn();
    const { container, getByRole } = await render(<Multi onChange={onChange} />);

    await fireEvent(getByRole('combobox'), 'focus');
    await fireEvent(getByRole('combobox'), 'blur');
    await fireEvent(listBox(container), 'mouseDown', mouseDown());
    await pastCloseDelay();
    await fireEvent.press(getByRole('option', { name: 'São Paulo' }));

    expect(onChange).toHaveBeenCalledWith(['sp']);
    expect(getByRole('option', { name: 'Rio de Janeiro' })).toBeTruthy();
  });

  test('Select: blur, mouseDown, delay, press still commits', async () => {
    const onChange = jest.fn();
    const { container, getByRole } = await render(
      <Select label="Cidade" options={CITIES} value="" onChange={onChange} />
    );

    await fireEvent.press(getByRole('combobox'));
    await fireEvent(getByRole('combobox'), 'blur');
    await fireEvent(listBox(container), 'mouseDown', mouseDown());
    await pastCloseDelay();
    await fireEvent.press(getByRole('option', { name: 'São Paulo' }));

    expect(onChange).toHaveBeenCalledWith('sp');
  });

  test('Enter on a closed Combobox input is prevented so the field keeps focus', async () => {
    const { getByRole } = await render(
      <Combobox label="Cidade" options={CITIES} value="" onChange={jest.fn()} />
    );

    const enter = keyEvent('Enter');
    await fireEvent(getByRole('combobox'), 'keyPress', enter);
    expect(enter.preventDefault).toHaveBeenCalled();
  });
});
