import { act, fireEvent, render } from '@testing-library/react-native';
import { Platform, StyleSheet, Text } from 'react-native';

import { Stepper } from '../Stepper';
import { Wizard, type WizardStep } from '../Wizard';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    width: 1024,
    height: 768,
    scale: 2,
    fontScale: 1,
  })),
}));

const useWindowDimensions = jest.requireMock(
  'react-native/Libraries/Utilities/useWindowDimensions'
).default as jest.Mock;

describe('Stepper', () => {
  const steps = [
    { label: 'Dados' },
    { label: 'Endereço', description: 'opcional' },
    { label: 'Revisão' },
  ];

  test('marks completed steps with a check and the active one as selected', async () => {
    const { getByText, getByLabelText, queryByText } = await render(
      <Stepper steps={steps} current={1} />
    );

    expect(getByText('✓')).toBeTruthy();
    expect(queryByText('1')).toBeNull();
    expect(getByText('2')).toBeTruthy();
    expect(getByText('opcional')).toBeTruthy();
    expect(getByLabelText('Endereço, opcional').props.accessibilityState.selected).toBe(true);
    expect(getByLabelText('Revisão').props.accessibilityState.selected).toBe(false);
  });

  test('is read-only without onStepClick and pressable with it', async () => {
    const onStepClick = jest.fn();
    const { queryAllByRole, rerender, getAllByRole } = await render(
      <Stepper steps={steps} current={0} />
    );
    expect(queryAllByRole('button')).toHaveLength(0);

    await rerender(<Stepper steps={steps} current={0} onStepClick={onStepClick} />);
    await fireEvent.press(getAllByRole('button')[2]);

    expect(onStepClick).toHaveBeenCalledWith(2);
  });

  test('pressable steps stay list items and announce the description', async () => {
    const { getByRole } = await render(
      <Stepper steps={steps} current={1} onStepClick={jest.fn()} />
    );

    const button = getByRole('button', { name: 'Endereço, opcional' });
    expect(button.parent?.props.role).toBe('listitem');
    expect(button.parent?.parent?.props.role).toBe('list');
    expect(button.props.accessibilityState.selected).toBe(true);
    expect(getByRole('button', { name: 'Revisão' })).toBeTruthy();
  });

  test('switches horizontal Stepper to column below 640 and keeps vertical unchanged', async () => {
    useWindowDimensions.mockReturnValue({
      width: 390,
      height: 844,
      scale: 2,
      fontScale: 1,
    });
    const { getByLabelText, rerender } = await render(
      <Stepper steps={steps} current={1} orientation="horizontal" />
    );
    expect(StyleSheet.flatten(getByLabelText('Dados').parent?.props.style).flexDirection).toBe(
      'column'
    );

    useWindowDimensions.mockReturnValue({
      width: 1024,
      height: 768,
      scale: 2,
      fontScale: 1,
    });
    await rerender(<Stepper steps={steps} current={1} orientation="horizontal" />);
    expect(StyleSheet.flatten(getByLabelText('Dados').parent?.props.style).flexDirection).toBe(
      'row'
    );

    await rerender(<Stepper steps={steps} current={1} orientation="vertical" />);
    expect(StyleSheet.flatten(getByLabelText('Dados').parent?.props.style).flexDirection).toBe(
      'column'
    );
  });

  test('exposes aria-current="step" on web, accessible on read-only text steps, and hitSlop on clickable steps', async () => {
    const originalOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    try {
      const { getByLabelText, getByRole, rerender } = await render(
        <Stepper steps={steps} current={1} />
      );
      const activeItem = getByLabelText('Endereço, opcional');
      expect(activeItem.props['aria-current']).toBe('step');
      expect(activeItem.props.accessible).toBe(true);
      expect(getByLabelText('Revisão').props['aria-current']).toBeUndefined();

      await rerender(<Stepper steps={steps} current={1} onStepClick={jest.fn()} />);
      const activeBtn = getByRole('button', { name: 'Endereço, opcional' });
      expect(activeBtn.props['aria-current']).toBe('step');
      expect(activeBtn.props.hitSlop).toEqual({ top: 8, bottom: 8 });
      expect(getByRole('button', { name: 'Revisão' }).props['aria-current']).toBeUndefined();
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    }
  });
});

describe('Wizard', () => {
  const makeSteps = (validate?: () => boolean | Promise<boolean>): WizardStep[] => [
    { id: 'a', label: 'Primeiro', content: <Text>Corpo A</Text>, validate },
    { id: 'b', label: 'Segundo', optional: true, content: 'Corpo B' },
    {
      id: 'c',
      label: 'Terceiro',
      content: ({ back }) => <Text onPress={back}>Corpo C</Text>,
    },
  ];

  test('advances, goes back and completes with PT-BR default labels', async () => {
    const onComplete = jest.fn();
    const onStepChange = jest.fn();
    const { getByText, getByRole } = await render(
      <Wizard steps={makeSteps()} onComplete={onComplete} onStepChange={onStepChange} />
    );

    expect(getByText('Corpo A')).toBeTruthy();
    expect(
      getByRole('button', { name: 'Voltar' }).props.accessibilityState.disabled
    ).toBe(true);
    expect(getByText('(opcional)')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'Avançar' }));
    expect(getByText('Corpo B')).toBeTruthy();
    expect(onStepChange).toHaveBeenLastCalledWith(
      1,
      expect.objectContaining({ id: 'b' })
    );

    await fireEvent.press(getByRole('button', { name: 'Avançar' }));
    await fireEvent.press(getByRole('button', { name: 'Concluir' }));
    expect(onComplete).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByText('Corpo C'));
    expect(getByText('Corpo B')).toBeTruthy();
  });

  test('a failing or throwing gate keeps the user on the step', async () => {
    const validate = jest
      .fn()
      .mockReturnValueOnce(false)
      .mockRejectedValueOnce(new Error('x'));
    const { getByText, getByRole } = await render(<Wizard steps={makeSteps(validate)} />);

    await fireEvent.press(getByRole('button', { name: 'Avançar' }));
    await fireEvent.press(getByRole('button', { name: 'Avançar' }));

    expect(validate).toHaveBeenCalledTimes(2);
    expect(getByText('Corpo A')).toBeTruthy();
  });

  test('async gate disables Next while pending', async () => {
    let resolve: (ok: boolean) => void = () => undefined;
    const validate = () => new Promise<boolean>((done) => (resolve = done));
    const { getByText, getByRole } = await render(<Wizard steps={makeSteps(validate)} />);

    await fireEvent.press(getByRole('button', { name: 'Avançar' }));
    expect(getByRole('button', { name: /Avançar/ }).props.accessibilityState.busy).toBe(
      true
    );

    await act(async () => resolve(true));
    expect(getByText('Corpo B')).toBeTruthy();
  });

  test('controlled index, English locale, clickable steps validate the jump', async () => {
    const onStepChange = jest.fn();
    const validate = jest.fn(() => true);
    const { getByRole, getByText } = await render(
      <Wizard
        steps={makeSteps(validate)}
        activeIndex={0}
        onStepChange={onStepChange}
        clickableSteps
        locale="en"
      />
    );

    expect(getByText('(optional)')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Terceiro' }));

    expect(validate).toHaveBeenCalledTimes(1);
    expect(onStepChange).toHaveBeenCalledWith(2, expect.objectContaining({ id: 'c' }));
    expect(getByText('Corpo A')).toBeTruthy();
    expect(getByRole('button', { name: 'Next' })).toBeTruthy();
  });

  test('renderActions replaces the default buttons', async () => {
    const { getByText, queryByRole } = await render(
      <Wizard
        steps={makeSteps()}
        renderActions={({ next, activeIndex }) => (
          <Text onPress={() => void next()}>Passo {activeIndex + 1}</Text>
        )}
      />
    );

    expect(queryByRole('button', { name: 'Avançar' })).toBeNull();
    await fireEvent.press(getByText('Passo 1'));
    expect(getByText('Passo 2')).toBeTruthy();
  });
});
