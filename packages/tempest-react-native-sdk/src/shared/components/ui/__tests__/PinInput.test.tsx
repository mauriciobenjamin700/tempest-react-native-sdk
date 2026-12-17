import { fireEvent, render } from '@testing-library/react-native';
import { TextInput, type TextInputProps } from 'react-native';

import { PinInput } from '../PinInput';
import { applyCellText } from '../PinInput/logic';

/**
 * Spies on the mocked `TextInput.focus` and records which cell (by its
 * accessibility label) received focus, in order.
 *
 * @returns The list of focused cell labels and the spy to restore.
 */
function spyOnFocus() {
  const focused: string[] = [];
  const spy = jest
    .spyOn(TextInput.prototype, 'focus')
    .mockImplementation(function (this: unknown) {
      const { props } = this as { props: TextInputProps };
      focused.push(String(props.accessibilityLabel));
    });
  return { focused, spy };
}

describe('applyCellText', () => {
  const cells = (value: string, length = 6) =>
    Array.from({ length }, (_, index) => value[index] ?? '');

  test('a paste into a later empty cell replaces the whole value', () => {
    expect(applyCellText(cells('123'), 3, '987654', 'numeric')).toEqual({
      value: '987654',
      focus: 5,
    });
  });

  test('a paste into a filled cell without selection drops the old char', () => {
    expect(applyCellText(cells('129'), 2, '9456', 'numeric')).toEqual({
      value: '456',
      focus: 3,
    });
  });

  test('a 2-character paste over a selected filled cell is kept whole', () => {
    const full = { start: 0, end: 1 };
    expect(applyCellText(cells('5', 4), 0, '12', 'numeric', full)).toEqual({
      value: '12',
      focus: 2,
    });
    expect(applyCellText(cells('1', 4), 0, '12', 'numeric', full)).toEqual({
      value: '12',
      focus: 2,
    });
  });

  test('a 2-character paste that does not contain the old char is a paste', () => {
    expect(applyCellText(cells('5', 4), 0, '12', 'numeric')).toEqual({
      value: '12',
      focus: 2,
    });
  });

  test('typing next to the old char keeps only the new one', () => {
    expect(applyCellText(cells('12', 3), 0, '19', 'numeric')).toEqual({
      value: '92',
      focus: 1,
    });
    expect(applyCellText(cells('12', 3), 0, '91', 'numeric')).toEqual({
      value: '92',
      focus: 1,
    });
    const caretAtEnd = { start: 1, end: 1 };
    expect(applyCellText(cells('12', 3), 0, '19', 'numeric', caretAtEnd)).toEqual(
      { value: '92', focus: 1 }
    );
  });

  test('keeps the inherited web SDK gap closing of the joined value', () => {
    expect(applyCellText(cells('123456'), 2, '', 'numeric')?.value).toBe(
      '12456'
    );
    expect(applyCellText(cells('12'), 4, '7', 'numeric')?.value).toBe('127');
  });

  test('ignores a selection that does not fit the old cell text', () => {
    const stale = { start: 3, end: 3 };
    expect(applyCellText(cells('5', 4), 0, '95', 'numeric', stale)).toEqual({
      value: '9',
      focus: 1,
    });
  });
});

describe('PinInput', () => {
  afterEach(() => jest.restoreAllMocks());

  test('pasting into a later cell replaces the whole code', async () => {
    const onComplete = jest.fn();
    const { getByLabelText } = await render(
      <PinInput length={6} defaultValue="123" onComplete={onComplete} />
    );

    await fireEvent.changeText(getByLabelText('Dígito 4'), '987654');

    expect(onComplete).toHaveBeenCalledWith('987654');
    expect(getByLabelText('Dígito 1').props.value).toBe('9');
  });

  test('pasting over a selected filled cell keeps a 2-character code', async () => {
    const onChange = jest.fn();
    const { getByLabelText } = await render(
      <PinInput length={4} defaultValue="1" onChange={onChange} />
    );
    const cell = getByLabelText('Dígito 1');

    await fireEvent(cell, 'selectionChange', {
      nativeEvent: { selection: { start: 0, end: 1 } },
    });
    await fireEvent.changeText(cell, '12');

    expect(onChange).toHaveBeenLastCalledWith('12');
  });

  test('typing moves focus forward and arrows move it both ways', async () => {
    const { focused } = spyOnFocus();
    const { getByLabelText } = await render(<PinInput length={3} />);

    await fireEvent.changeText(getByLabelText('Dígito 1'), '1');
    await fireEvent(getByLabelText('Dígito 2'), 'keyPress', {
      nativeEvent: { key: 'ArrowLeft' },
    });
    await fireEvent(getByLabelText('Dígito 2'), 'keyPress', {
      nativeEvent: { key: 'ArrowRight' },
    });

    expect(focused).toEqual(['Dígito 2', 'Dígito 1', 'Dígito 3']);
  });

  test('backspace on an empty cell moves focus back', async () => {
    const { focused } = spyOnFocus();
    const { getByLabelText } = await render(
      <PinInput length={3} defaultValue="12" />
    );

    await fireEvent(getByLabelText('Dígito 3'), 'keyPress', {
      nativeEvent: { key: 'Backspace' },
    });

    expect(focused).toEqual(['Dígito 2']);
  });

  test('autoFocus focuses the first cell on mount', async () => {
    const { focused } = spyOnFocus();
    await render(<PinInput length={3} autoFocus />);

    expect(focused).toEqual(['Dígito 1']);
  });

  test('a fixed controlled value ignores edits but reports them', async () => {
    const onChange = jest.fn();
    const { getByLabelText } = await render(
      <PinInput length={2} value="5" onChange={onChange} />
    );

    await fireEvent.changeText(getByLabelText('Dígito 1'), '8');

    expect(onChange).toHaveBeenCalledWith('8');
    expect(getByLabelText('Dígito 1').props.value).toBe('5');
  });
});
