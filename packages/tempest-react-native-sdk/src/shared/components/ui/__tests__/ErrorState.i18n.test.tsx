import { render, screen } from '@testing-library/react-native';

import { ErrorState, type ErrorStateProps } from '../ErrorState';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const state = (props: Partial<ErrorStateProps> = {}) => <ErrorState onRetry={jest.fn()} {...props} />;

describe('ErrorState i18n', () => {
  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', state()));
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    expect(screen.getByText("We couldn't load this information.")).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });

  it('lets the app catalog override tempest.errorState keys', async () => {
    await render(withLocale('es', state(), { es: { 'tempest.errorState.retry': 'Reintentar' } }));
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeTruthy();
    expect(screen.getByText('Algo deu errado')).toBeTruthy();
  });

  it('gives the locale prop and the text props precedence', async () => {
    await render(withLocale('pt-BR', state({ locale: 'en' })));
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    await render(withLocale('en', state({ title: 'Falhou', retryLabel: 'De novo', description: '' })));
    expect(screen.getByText('Falhou')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'De novo' })).toBeTruthy();
    expect(screen.queryByText("We couldn't load this information.")).toBeNull();
  });
});
