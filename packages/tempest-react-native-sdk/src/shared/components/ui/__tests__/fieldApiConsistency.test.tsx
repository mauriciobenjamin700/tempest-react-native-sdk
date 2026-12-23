import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { Combobox } from '../Combobox';
import { ContextMenu } from '../ContextMenu';
import { DatePicker } from '../DatePicker';
import type { DropdownMenuEntry } from '../DropdownMenu';
import { MultiSelect } from '../MultiSelect';
import { RangeSlider } from '../RangeSlider';
import { Slider } from '../Slider';
import { StepperInput } from '../StepperInput';
import { TimePicker } from '../TimePicker';

jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: unknown) => config,
  useTapGesture: (config: unknown) => config,
  useExclusiveGestures: (...gestures: unknown[]) => gestures,
  GestureDetector: ({ children }: { children: unknown }) => children,
}));

const NUMBERS = [
  { value: 1, label: 'Um' },
  { value: 2, label: 'Dois' },
];

/**
 * Flattened style of the rendered root.
 *
 * @param tree - `toJSON()` of the render.
 * @returns The root's style as one object.
 */
function rootStyle(tree: unknown): object | undefined {
  return StyleSheet.flatten((tree as { props: { style: object } }).props.style) ?? undefined;
}

describe('container style naming', () => {
  test('DatePicker takes containerStyle and keeps the deprecated wrapperStyle', async () => {
    const { toJSON, rerender } = await render(
      <DatePicker value="" onChange={jest.fn()} containerStyle={{ marginTop: 11 }} />
    );
    expect(rootStyle(toJSON())).toMatchObject({ marginTop: 11 });

    await rerender(<DatePicker value="" onChange={jest.fn()} wrapperStyle={{ marginTop: 7 }} />);
    expect(rootStyle(toJSON())).toMatchObject({ marginTop: 7 });
  });
});

describe('value formatter naming', () => {
  test('StepperInput takes formatValue and keeps the deprecated format', async () => {
    const { rerender } = await render(
      <StepperInput value={3} onChange={jest.fn()} formatValue={(n) => `${n} un.`} />
    );
    expect(screen.getByText('3 un.')).toBeTruthy();

    await rerender(<StepperInput value={3} onChange={jest.fn()} format={(n) => `${n} itens`} />);
    expect(screen.getByText('3 itens')).toBeTruthy();
  });
});

describe('numeric option values', () => {
  test('Combobox accepts number values and reports the option value', async () => {
    const onChange = jest.fn();
    await render(<Combobox label="Número" options={NUMBERS} value={1} onChange={onChange} />);

    expect(screen.getByRole('combobox', { name: 'Número' }).props.accessibilityValue).toMatchObject({
      text: 'Um',
    });
    await fireEvent.press(screen.getByRole('combobox', { name: 'Número' }));
    await fireEvent.press(screen.getByRole('option', { name: 'Dois' }));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  test('MultiSelect accepts number values and reports the option values', async () => {
    const onChange = jest.fn();
    await render(<MultiSelect label="Números" options={NUMBERS} value={[1]} onChange={onChange} />);

    expect(screen.getByText('Um')).toBeTruthy();
    await fireEvent.press(screen.getByRole('combobox', { name: 'Números' }));
    await fireEvent.press(screen.getByRole('option', { name: 'Dois' }));
    expect(onChange).toHaveBeenCalledWith([1, 2]);
  });
});

describe('required and error on every field', () => {
  test('Combobox marks the label and announces the error', async () => {
    await render(
      <Combobox label="Cidade" required error="Obrigatório" options={NUMBERS} value="" onChange={jest.fn()} />
    );
    expect(screen.getByText('*')).toBeTruthy();
    expect(screen.getByText('Obrigatório')).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Cidade' }).props.accessibilityHint).toBe('Obrigatório');
  });

  test('MultiSelect marks the label', async () => {
    await render(
      <MultiSelect label="Tags" required error="Escolha uma" options={NUMBERS} value={[]} onChange={jest.fn()} />
    );
    expect(screen.getByText('*')).toBeTruthy();
    expect(screen.getByText('Escolha uma')).toBeTruthy();
  });

  test('Slider shows the asterisk, replaces the helper with the error and hints the thumb', async () => {
    await render(
      <Slider
        label="Volume"
        required
        helperText="Ajuda"
        error="Alto demais"
        value={10}
        onChange={jest.fn()}
      />
    );
    expect(screen.getByText('*')).toBeTruthy();
    expect(screen.getByRole('alert')).toHaveTextContent('Alto demais');
    expect(screen.queryByText('Ajuda')).toBeNull();
    expect(screen.getByRole('adjustable', { name: 'Volume' }).props.accessibilityHint).toBe('Alto demais');
  });

  test('RangeSlider shows the error and hints both thumbs', async () => {
    await render(
      <RangeSlider label="Preço" required error="Faixa inválida" value={[10, 20]} onChange={jest.fn()} />
    );
    expect(screen.getByText('*')).toBeTruthy();
    expect(screen.getByRole('alert')).toHaveTextContent('Faixa inválida');
    for (const thumb of screen.getAllByRole('adjustable')) {
      expect(thumb.props.accessibilityHint).toBe('Faixa inválida');
    }
  });

  test('TimePicker shows the asterisk and the error', async () => {
    await render(
      <TimePicker label="Horário" required error="Escolha um horário" helperText="Ajuda" value="" onChange={jest.fn()} />
    );
    expect(screen.getByText('*')).toBeTruthy();
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha um horário');
    expect(screen.queryByText('Ajuda')).toBeNull();
  });
});

describe('ContextMenu with DropdownMenu entries', () => {
  test('renders a DropdownMenuEntry list', async () => {
    const onCopy = jest.fn();
    const entries: DropdownMenuEntry[] = [
      { type: 'label', id: 'l', label: 'Ações' },
      { type: 'item', id: 'copy', label: 'Copiar', onSelect: onCopy },
      { type: 'separator', id: 's' },
      { type: 'item', id: 'del', label: 'Apagar', danger: true, onSelect: jest.fn() },
    ];
    await render(
      <ContextMenu trigger="click" testID="ctx" items={entries}>
        <Text>Alvo</Text>
      </ContextMenu>
    );
    await fireEvent.press(screen.getByTestId('ctx'), { nativeEvent: { pageX: 10, pageY: 10 } });
    expect(screen.getByText('Ações')).toBeTruthy();
    await fireEvent.press(screen.getByRole('menuitem', { name: 'Copiar' }));
    expect(onCopy).toHaveBeenCalled();
  });
});

describe('TimePicker accessibility hint', () => {
  test('every column carries the error as its hint', async () => {
    await render(<TimePicker label="Horário" error="Escolha um horário" value="" onChange={jest.fn()} />);
    for (const name of ['Horas', 'Minutos']) {
      expect(screen.getByLabelText(name).props.accessibilityHint).toBe('Escolha um horário');
    }
  });
});
