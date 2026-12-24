import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { GoogleSignIn } from '..';
import { withLocale } from '../../__testUtils__/i18n';

const mockPrompt = jest.fn();
const mockExchange = jest.fn();
const mockUseAuthRequest = jest.fn();

jest.mock('expo-auth-session', () => ({
  ResponseType: { Code: 'code', IdToken: 'id_token' },
  makeRedirectUri: () => 'tempest://redirect',
  useAuthRequest: (...args: unknown[]) => mockUseAuthRequest(...args),
  exchangeCodeAsync: (...args: unknown[]) => mockExchange(...args),
}));

jest.mock('expo-crypto', () => ({ randomUUID: () => 'generated-nonce' }));

const IOS_ID = '123-abc.apps.googleusercontent.com';

beforeEach(() => {
  jest.clearAllMocks();
  mockUseAuthRequest.mockReturnValue([
    { redirectUri: 'tempest://redirect', codeVerifier: 'verifier' },
    null,
    mockPrompt,
  ]);
});

afterEach(() => jest.restoreAllMocks());

describe('GoogleSignIn', () => {
  it('redeems the code with PKCE and hands over the ID token', async () => {
    mockPrompt.mockResolvedValue({ type: 'success', params: { code: 'c1' } });
    mockExchange.mockResolvedValue({ idToken: 'id-token' });
    const onSuccess = jest.fn();
    await render(<GoogleSignIn clientId={IOS_ID} nonce="n1" locale="pt-BR" onSuccess={onSuccess} />);

    fireEvent.press(screen.getByRole('button', { name: 'Fazer login com o Google' }));

    await waitFor(() =>
      expect(onSuccess).toHaveBeenCalledWith(
        expect.objectContaining({ idToken: 'id-token', provider: 'google' })
      )
    );
    expect(mockExchange).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: IOS_ID, code: 'c1', extraParams: { code_verifier: 'verifier' } }),
      expect.objectContaining({ tokenEndpoint: 'https://oauth2.googleapis.com/token' })
    );
    expect(mockUseAuthRequest.mock.calls[0][0]).toMatchObject({
      clientId: IOS_ID,
      redirectUri: 'com.googleusercontent.apps.123-abc:/oauthredirect',
      extraParams: { hl: 'pt-BR', nonce: 'n1' },
    });
  });

  it('routes a throwing onSuccess to onError', async () => {
    mockPrompt.mockResolvedValue({ type: 'success', params: { id_token: 'id-token' } });
    const failure = new Error('session store offline');
    const onSuccess = jest.fn(() => Promise.reject(failure));
    const onError = jest.fn();
    await render(<GoogleSignIn clientId={IOS_ID} onSuccess={onSuccess} onError={onError} />);

    fireEvent.press(screen.getByRole('button', { name: 'Sign in with Google' }));

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ provider: 'google', message: 'session store offline', raw: failure })
      )
    );
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Sign in with Google' })).not.toBeDisabled()
    );
  });

  it('normalizes a provider error and ignores a cancel', async () => {
    const onError = jest.fn();
    const onSuccess = jest.fn();
    await render(
      <GoogleSignIn clientId={IOS_ID} text="continue_with" onSuccess={onSuccess} onError={onError} />
    );
    const button = screen.getByRole('button', { name: 'Continue with Google' });

    mockPrompt.mockResolvedValueOnce({ type: 'cancel' });
    fireEvent.press(button);
    await waitFor(() => expect(mockPrompt).toHaveBeenCalledTimes(1));

    mockPrompt.mockResolvedValueOnce({
      type: 'error',
      params: {},
      error: { code: 'access_denied', message: 'denied' },
    });
    fireEvent.press(button);
    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ provider: 'google', code: 'access_denied', message: 'denied' })
      )
    );
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('renders only the mark for icon shapes and is disabled without a client id for the platform', async () => {
    await render(<GoogleSignIn clientId={{ web: 'w' }} shape="circle" onSuccess={jest.fn()} />);
    const button = screen.getByRole('button', { name: 'Sign in with Google' });
    expect(screen.queryByText('Sign in with Google')).toBeNull();
    expect(screen.getByText('G')).toBeTruthy();
    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('has no default redirect on Android and stays disabled until one is given', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const { rerender } = await render(<GoogleSignIn clientId="android-id" onSuccess={jest.fn()} />);
    expect(screen.getByRole('button').props.accessibilityState).toMatchObject({ disabled: true });
    await rerender(
      <GoogleSignIn clientId="android-id" redirectUri="com.app:/oauthredirect" onSuccess={jest.fn()} />
    );
    expect(screen.getByRole('button').props.accessibilityState).toMatchObject({ disabled: false });
    expect(mockUseAuthRequest.mock.lastCall?.[0]).toMatchObject({ redirectUri: 'com.app:/oauthredirect' });
  });

  it('sends a generated nonce with the web id_token request', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    await render(<GoogleSignIn clientId="web-id" onSuccess={jest.fn()} />);
    expect(mockUseAuthRequest.mock.calls[0][0]).toMatchObject({
      responseType: 'id_token',
      redirectUri: 'tempest://redirect',
      extraParams: { nonce: 'generated-nonce' },
    });
  });
});

describe('GoogleSignIn i18n', () => {
  const button = (props: Partial<React.ComponentProps<typeof GoogleSignIn>> = {}) => (
    <GoogleSignIn clientId={IOS_ID} onSuccess={jest.fn()} {...props} />
  );

  it('stays English with no provider and no locale', async () => {
    await render(button({ text: 'continue_with' }));
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeTruthy();
  });

  it('follows the provider language, the catalog, the locale prop and the label', async () => {
    await render(withLocale('pt-BR', button()));
    expect(screen.getByRole('button', { name: 'Fazer login com o Google' })).toBeTruthy();
    await render(withLocale('es', button(), { es: { 'tempest.googleSignIn.signinWith': 'Acceder con Google' } }));
    expect(screen.getByRole('button', { name: 'Acceder con Google' })).toBeTruthy();
    await render(withLocale('pt-BR', button({ locale: 'en' })));
    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeTruthy();
    await render(withLocale('en', button({ label: 'Entrar com Google' })));
    expect(screen.getByRole('button', { name: 'Entrar com Google' })).toBeTruthy();
  });
});
