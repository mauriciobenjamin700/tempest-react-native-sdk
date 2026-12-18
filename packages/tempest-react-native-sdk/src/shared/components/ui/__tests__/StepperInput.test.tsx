import { fireEvent, render } from '@testing-library/react-native';
import { createRef, type ComponentRef } from 'react';
import { Text, View } from 'react-native';

import { StepperInput } from '../StepperInput';

describe('StepperInput', () => {
  test('increments and decrements by step with the default PT-BR names', async () => {
    const onChange = jest.fn();
    const { getByRole, getByText } = await render(
      <StepperInput value={4} onChange={onChange} step={2} label="Quantidade" />
    );

    await fireEvent.press(getByRole('button', { name: 'Aumentar' }));
    await fireEvent.press(getByRole('button', { name: 'Diminuir' }));

    expect(onChange.mock.calls).toEqual([[6], [2]]);
    expect(getByText('Quantidade')).toBeTruthy();
    expect(getByText('4')).toBeTruthy();
  });

  test('clamps to the bounds and disables the button at each bound', async () => {
    const onChange = jest.fn();
    const { getByRole, rerender } = await render(
      <StepperInput value={9} onChange={onChange} min={1} max={10} step={5} />
    );

    await fireEvent.press(getByRole('button', { name: 'Aumentar' }));
    expect(onChange).toHaveBeenLastCalledWith(10);

    await rerender(<StepperInput value={10} onChange={onChange} min={1} max={10} />);
    expect(getByRole('button', { name: 'Aumentar' })).toBeDisabled();
    expect(getByRole('button', { name: 'Diminuir' })).toBeEnabled();

    await rerender(<StepperInput value={1} onChange={onChange} min={1} max={10} />);
    expect(getByRole('button', { name: 'Diminuir' })).toBeDisabled();
  });

  test('disabled blocks both buttons; format, labels, node label and ref apply', async () => {
    const onChange = jest.fn();
    const ref = createRef<ComponentRef<typeof View>>();
    const { getByRole, getByText } = await render(
      <StepperInput
        ref={ref}
        value={3}
        onChange={onChange}
        disabled
        format={(v) => `${v} un.`}
        labels={{ decrement: 'Menos', increment: 'Mais' }}
        label={<Text>Itens</Text>}
      />
    );

    await fireEvent.press(getByRole('button', { name: 'Mais' }));
    await fireEvent.press(getByRole('button', { name: 'Menos' }));

    expect(onChange).not.toHaveBeenCalled();
    expect(getByText('3 un.')).toBeTruthy();
    expect(getByText('Itens')).toBeTruthy();
    expect(ref.current).not.toBeNull();
  });

  test.each([
    [0.1, 0.2, 0.3],
    [1.25, 0.5, 1.75],
  ])('emits %d + %d without float drift', async (value, step, expected) => {
    const onChange = jest.fn();
    const { getByRole } = await render(<StepperInput value={value} step={step} onChange={onChange} />);

    await fireEvent.press(getByRole('button', { name: 'Aumentar' }));

    expect(onChange).toHaveBeenCalledWith(expected);
  });
});
