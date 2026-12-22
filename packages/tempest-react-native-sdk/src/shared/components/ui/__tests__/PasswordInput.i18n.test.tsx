import { render, screen } from '@testing-library/react-native';

import { PasswordInput, type PasswordInputProps } from '../PasswordInput';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const field = (props: Partial<PasswordInputProps> = {}) => (
  <PasswordInput label="Senha" value="abc1" showStrength {...props} />
);

describe('PasswordInput i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(field());
    expect(screen.getByLabelText('Mostrar senha')).toBeTruthy();
    expect(screen.getByText('Fraca')).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', field()));
    expect(screen.getByLabelText('Show password')).toBeTruthy();
    expect(screen.getByText('Weak')).toBeTruthy();
  });

  it('lets the app catalog override the tempest keys', async () => {
    await render(
      withLocale('es', field(), {
        es: { 'tempest.password.show': 'Mostrar contraseña', 'tempest.password.strength1': 'Débil' },
      })
    );
    expect(screen.getByLabelText('Mostrar contraseña')).toBeTruthy();
    expect(screen.getByText('Débil')).toBeTruthy();
  });

  it('gives the locale prop and the label props precedence', async () => {
    await render(withLocale('pt-BR', field({ locale: 'en' })));
    expect(screen.getByLabelText('Show password')).toBeTruthy();
    await render(
      withLocale(
        'en',
        field({ toggleLabels: { show: 'Ver', hide: 'Ocultar' }, strengthLabels: ['a', 'b', 'c', 'd', 'e'] })
      )
    );
    expect(screen.getByLabelText('Ver')).toBeTruthy();
    expect(screen.getByText('b')).toBeTruthy();
  });
});
