import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { GoogleSignIn } from '..';

const mockPrompt = jest.fn();
const mockExchange = jest.fn();
const mockUseAuthRequest = jest.fn();

jest.mock('expo-auth-session', () => ({
  ResponseType: { Code: 'code', IdToken: 'id_token' },
  makeRedirectUri: () => 'tempest://redirect',
  useAuthRequest: (...args: unknown[]) => mockUseAuthRequest(...args),
  exchangeCodeAsync: (...args: unknown[]) => mockExchange(...args),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockUseAuthRequest.mockReturnValue([
    { redirectUri: 'tempest://redirect', codeVerifier: 'verifier' },
    null,
    mockPrompt,
  ]);
});

describe('GoogleSignIn', () => {
  it('redeems the code with PKCE and hands over the ID token', async () => {
    mockPrompt.mockResolvedValue({ type: 'success', params: { code: 'c1' } });
    mockExchange.mockResolvedValue({ idToken: 'id-token' });
    const onSuccess = jest.fn();
    await render(<GoogleSignIn clientId="cid" nonce="n1" locale="pt-BR" onSuccess={onSuccess} />);

    fireEvent.press(screen.getByRole('button', { name: 'Sign in with Google' }));

    await waitFor(() =>
      expect(onSuccess).toHaveBeenCalledWith(
        expect.objectContaining({ idToken: 'id-token', provider: 'google' })
      )
    );
    expect(mockExchange).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: 'cid', code: 'c1', extraParams: { code_verifier: 'verifier' } }),
      expect.objectContaining({ tokenEndpoint: 'https://oauth2.googleapis.com/token' })
    );
    expect(mockUseAuthRequest.mock.calls[0][0]).toMatchObject({
      clientId: 'cid',
      extraParams: { hl: 'pt-BR', nonce: 'n1' },
    });
  });

  it('normalizes a provider error and ignores a cancel', async () => {
    const onError = jest.fn();
    const onSuccess = jest.fn();
    await render(
      <GoogleSignIn clientId="cid" text="continue_with" onSuccess={onSuccess} onError={onError} />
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
});
