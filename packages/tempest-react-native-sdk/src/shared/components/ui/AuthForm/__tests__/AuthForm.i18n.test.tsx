import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { AuthPage } from '../../AuthPage';
import { withLocale } from '../../__testUtils__/i18n';
import { LoginForm, type LoginFormProps } from '../presets';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const login = (props: Partial<LoginFormProps> = {}) => <LoginForm onSubmit={jest.fn()} {...props} />;

async function submit(label: string) {
  await act(async () => {
    fireEvent.press(screen.getByText(label));
  });
}

describe('AuthForm i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(login());
    await submit('Entrar');
    expect(screen.getByLabelText('Senha')).toBeTruthy();
    expect(screen.getByText('Informe seu e-mail')).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', login()));
    await submit('Sign in');
    expect(screen.getByLabelText('Password')).toBeTruthy();
    expect(screen.getByText('Enter your email')).toBeTruthy();
  });

  it('lets the app catalog override the tempest keys, schema messages included', async () => {
    await render(
      withLocale('es', login(), {
        es: { 'tempest.auth.signIn': 'Entrar ya', 'tempest.auth.emailRequired': 'Escribe tu correo' },
      })
    );
    await submit('Entrar ya');
    expect(screen.getByText('Escribe tu correo')).toBeTruthy();
  });

  it('gives the locale prop and the label props precedence', async () => {
    await render(withLocale('pt-BR', login({ locale: 'en' })));
    expect(screen.getByText('Sign in')).toBeTruthy();
    await render(withLocale('en', login({ submitLabel: 'Go', links: { signUp: '/x' }, labels: { signUp: 'Join' } })));
    expect(screen.getByText('Go')).toBeTruthy();
    expect(screen.getByText('Join')).toBeTruthy();
  });
});

describe('AuthPage i18n', () => {
  it('names the back action from the catalog, the locale prop or the label', async () => {
    await render(<AuthPage back="/" />);
    expect(screen.getByText('Voltar')).toBeTruthy();
    await render(withLocale('en', <AuthPage back="/" />));
    expect(screen.getByText('Back')).toBeTruthy();
    await render(withLocale('es', <AuthPage back="/" />, { es: { 'tempest.auth.back': 'Atrás' } }));
    expect(screen.getByText('Atrás')).toBeTruthy();
    await render(withLocale('pt-BR', <AuthPage back="/" locale="en" />));
    expect(screen.getByText('Back')).toBeTruthy();
    await render(withLocale('en', <AuthPage back={{ to: '/', label: 'Sair' }} />));
    expect(screen.getByText('Sair')).toBeTruthy();
  });
});
