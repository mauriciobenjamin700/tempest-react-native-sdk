import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { withLocale } from '../../../shared/components/ui/__testUtils__/i18n';

import { OnboardingScreen } from '../screens/OnboardingScreen';
import { type OnboardingStep } from '../types';

const THREE_STEPS: OnboardingStep[] = [
  {
    id: 'welcome',
    badge: 'Passo 1',
    title: 'Bem-vindo ao Tempest SDK',
    description: 'Base reutilizável para construir apps React Native consistentes.',
    illustration: <Text>ILLUSTRATION-1</Text>,
  },
  {
    id: 'theme',
    badge: 'Passo 2',
    title: 'Tema & Primitivas Prontas',
    description: 'Tokens claros e escuros com componentes desacoplados.',
    illustration: <Text>ILLUSTRATION-2</Text>,
  },
  {
    id: 'storage',
    badge: 'Passo 3',
    title: 'Preferências Persistidas',
    description: 'Armazenamento local seguro com hidratação previsível.',
    illustration: <Text>ILLUSTRATION-3</Text>,
  },
];

describe('OnboardingScreen', () => {
  test('navigates across 3 steps and triggers onComplete only on the final step', async () => {
    const onComplete = jest.fn();
    const { getByTestId, getByText, queryByText } = await render(
      <OnboardingScreen steps={THREE_STEPS} onComplete={onComplete} />
    );

    expect(getByText('Bem-vindo ao Tempest SDK')).toBeTruthy();
    expect(getByText('ILLUSTRATION-1')).toBeTruthy();
    expect(getByTestId('onboarding-slide-welcome').props.accessibilityState).toEqual({
      selected: true,
    });
    expect(getByTestId('step-indicator').props.accessibilityValue).toEqual({
      min: 1,
      max: 3,
      now: 1,
    });
    expect(queryByText('Começar')).toBeNull();

    await fireEvent.press(getByText('Próximo'));
    expect(onComplete).not.toHaveBeenCalled();
    expect(getByTestId('onboarding-slide-theme').props.accessibilityState).toEqual({
      selected: true,
    });
    expect(getByTestId('step-indicator').props.accessibilityValue).toEqual({
      min: 1,
      max: 3,
      now: 2,
    });
    expect(queryByText('Começar')).toBeNull();

    await fireEvent.press(getByText('Próximo'));
    expect(onComplete).not.toHaveBeenCalled();
    expect(getByTestId('onboarding-slide-storage').props.accessibilityState).toEqual({
      selected: true,
    });
    expect(getByTestId('step-indicator').props.accessibilityValue).toEqual({
      min: 1,
      max: 3,
      now: 3,
    });
    expect(getByText('Começar')).toBeTruthy();

    await fireEvent.press(getByText('Começar'));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  test('allows navigating back without dropping below index 0', async () => {
    const onComplete = jest.fn();
    const { getByTestId, getByText, queryByText } = await render(
      <OnboardingScreen steps={THREE_STEPS} onComplete={onComplete} />
    );

    expect(queryByText('Voltar')).toBeNull();

    await fireEvent.press(getByText('Próximo'));
    expect(getByTestId('onboarding-slide-theme').props.accessibilityState).toEqual({
      selected: true,
    });
    expect(getByText('Voltar')).toBeTruthy();

    await fireEvent.press(getByText('Voltar'));
    expect(getByTestId('onboarding-slide-welcome').props.accessibilityState).toEqual({
      selected: true,
    });
    expect(getByTestId('step-indicator').props.accessibilityValue).toEqual({
      min: 1,
      max: 3,
      now: 1,
    });
    expect(queryByText('Voltar')).toBeNull();
    expect(onComplete).not.toHaveBeenCalled();
  });

  test('calls onSkip when skip button is pressed on non-final step', async () => {
    const onComplete = jest.fn();
    const onSkip = jest.fn();
    const { getByText, queryByText } = await render(
      <OnboardingScreen
        steps={THREE_STEPS}
        onComplete={onComplete}
        onSkip={onSkip}
      />
    );

    await fireEvent.press(getByText('Pular'));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();

    await fireEvent.press(getByText('Próximo'));
    await fireEvent.press(getByText('Próximo'));
    expect(queryByText('Pular')).toBeNull();
  });

  test('handles single-step onboarding directly with finish CTA', async () => {
    const onComplete = jest.fn();
    const onSkip = jest.fn();
    const singleStep: OnboardingStep[] = [THREE_STEPS[0]];

    const { getByText, queryByText } = await render(
      <OnboardingScreen
        steps={singleStep}
        onComplete={onComplete}
        onSkip={onSkip}
      />
    );

    expect(getByText('Bem-vindo ao Tempest SDK')).toBeTruthy();
    expect(queryByText('Próximo')).toBeNull();
    expect(queryByText('Voltar')).toBeNull();
    expect(queryByText('Pular')).toBeNull();
    expect(getByText('Começar')).toBeTruthy();

    await fireEvent.press(getByText('Começar'));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
  });

  test('clamps horizontal swipe scroll offsets within valid step bounds', async () => {
    const onComplete = jest.fn();
    const { getByTestId } = await render(
      <OnboardingScreen steps={THREE_STEPS} onComplete={onComplete} />
    );

    const pager = getByTestId('onboarding-pager');
    const list = getByTestId('onboarding-list');

    await fireEvent(pager, 'layout', {
      nativeEvent: { layout: { width: 360, height: 500, x: 0, y: 0 } },
    });

    await fireEvent(list, 'momentumScrollEnd', {
      nativeEvent: { contentOffset: { x: 9999, y: 0 } },
    });
    expect(getByTestId('step-indicator').props.accessibilityValue).toEqual({
      min: 1,
      max: 3,
      now: 3,
    });
    expect(onComplete).not.toHaveBeenCalled();

    await fireEvent(list, 'momentumScrollEnd', {
      nativeEvent: { contentOffset: { x: -500, y: 0 } },
    });
    expect(getByTestId('step-indicator').props.accessibilityValue).toEqual({
      min: 1,
      max: 3,
      now: 1,
    });
  });
});

describe('OnboardingScreen i18n', () => {
  const screen = (props: Partial<React.ComponentProps<typeof OnboardingScreen>> = {}) => (
    <OnboardingScreen steps={THREE_STEPS} onComplete={jest.fn()} onSkip={jest.fn()} {...props} />
  );

  test('speaks pt-BR with no provider and English under an en provider', async () => {
    const pt = await render(screen());
    expect(pt.getByText('Próximo')).toBeTruthy();
    expect(pt.getByLabelText('Passo 1 de 3')).toBeTruthy();
    const en = await render(withLocale('en', screen()));
    expect(en.getByText('Next')).toBeTruthy();
    expect(en.getByText('Skip')).toBeTruthy();
    expect(en.getByLabelText('Step 1 of 3')).toBeTruthy();
    expect(en.getByLabelText('Go to step 2')).toBeTruthy();
  });

  test('lets the catalog, the locale prop and the label props win in that order', async () => {
    const es = await render(withLocale('es', screen(), { es: { 'tempest.onboarding.next': 'Siguiente' } }));
    expect(es.getByText('Siguiente')).toBeTruthy();
    const prop = await render(withLocale('pt-BR', screen({ locale: 'en' })));
    expect(prop.getByLabelText('Step 1 of 3')).toBeTruthy();
    const label = await render(withLocale('en', screen({ nextLabel: 'Seguir' })));
    expect(label.getByText('Seguir')).toBeTruthy();
  });
});
