import { render, screen } from '@testing-library/react-native';

import { withLocale } from '../../../shared/components/ui/__testUtils__/i18n';
import { StepIndicator, type StepIndicatorProps } from '../components/StepIndicator';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const indicator = (props: Partial<StepIndicatorProps> = {}) => (
  <StepIndicator total={3} currentIndex={0} onSelectStep={jest.fn()} {...props} />
);
const progress = () => screen.getByTestId('step-indicator').props.accessibilityLabel;
const dot = () => screen.getByTestId('step-indicator-dot-1').props.accessibilityLabel;

describe('StepIndicator i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(indicator());
    expect(progress()).toBe('Passo 1 de 3');
    expect(dot()).toBe('Ir para o passo 2');
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', indicator()));
    expect(progress()).toBe('Step 1 of 3');
    expect(dot()).toBe('Go to step 2');
  });

  it('lets the app catalog override the tempest.stepIndicator keys', async () => {
    const es = { 'tempest.stepIndicator.progress': 'Paso {current} de {total}' };
    await render(withLocale('es', indicator(), { es }));
    expect(progress()).toBe('Paso 1 de 3');
  });

  it('gives the locale prop precedence over the catalog', async () => {
    await render(withLocale('es', indicator({ locale: 'en' }), { es: { 'tempest.stepIndicator.goTo': 'x' } }));
    expect(dot()).toBe('Go to step 2');
  });
});
