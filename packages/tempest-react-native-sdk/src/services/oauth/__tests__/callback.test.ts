import { createTempestAuth } from '../../auth/create-tempest-auth';
import { createApiClient } from '../../http/apiClient';
import { createHttpClient } from '../../../shared/utils/request';

import { exchangeOAuthCallback, OAuthCallbackError, readOAuthCallbackParams } from '../callback';

describe('readOAuthCallbackParams', () => {
  it('reads code and state from a query string', () => {
    expect(readOAuthCallbackParams('?code=4%2F0Ab&state=s1&scope=email')).toEqual({
      code: '4/0Ab',
      state: 's1',
    });
  });

  it('reads a full deep-link redirect URL and ignores the fragment', () => {
    expect(readOAuthCallbackParams('myapp://oauth/callback?code=c1&state=s1#frag')).toEqual({
      code: 'c1',
      state: 's1',
    });
  });

  it('reads the params record of an auth-session result', () => {
    expect(readOAuthCallbackParams({ code: 'c2', state: 's2' })).toEqual({ code: 'c2', state: 's2' });
  });

  it('refuses a callback without state, code, or with a provider error', () => {
    expect(() => readOAuthCallbackParams('?code=x')).toThrow(
      expect.objectContaining({ reason: 'missing_state' })
    );
    expect(() => readOAuthCallbackParams('?state=s')).toThrow(
      expect.objectContaining({ reason: 'missing_code' })
    );
    const denied = (): unknown => readOAuthCallbackParams('?error=access_denied&state=s');
    expect(denied).toThrow(OAuthCallbackError);
    expect(denied).toThrow(expect.objectContaining({ providerError: 'access_denied' }));
  });
});

describe('exchangeOAuthCallback', () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('forwards code and state with credentials and without auth', async () => {
    const fetchMock = jest.fn(
      async () =>
        new Response(JSON.stringify({ access_token: 'jwt' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const api = createHttpClient({
      baseURL: 'https://api.example.test/api',
      auth: { getAccessToken: () => 'STALE', refreshAccessToken: async () => undefined },
    });

    const result = await exchangeOAuthCallback<{ access_token: string }>(api, 'google', {
      search: 'myapp://cb?code=c1&state=s1',
    });

    expect(result).toEqual({ access_token: 'jwt' });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.example.test/api/auth/oauth/google/callback?code=c1&state=s1');
    expect(init.credentials).toBe('include');
    expect(new Headers(init.headers).get('Authorization')).toBeNull();
  });

  it('forwards a state cookie the app captured itself', async () => {
    const fetchMock = jest.fn(async () => new Response('{}', { status: 200 }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    await exchangeOAuthCallback(createHttpClient(), 'google', {
      search: '?code=c1&state=s1',
      headers: { Cookie: 'oauth_state=s1' },
    });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(new Headers(init.headers).get('Cookie')).toBe('oauth_state=s1');
  });

  it('never calls the backend for an invalid redirect', async () => {
    const fetchMock = jest.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    await expect(
      exchangeOAuthCallback(createHttpClient(), 'google', { search: '?code=c1' })
    ).rejects.toThrow(OAuthCallbackError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('accepts the ApiClient of createApiClient and of createTempestAuth', async () => {
    const fetcher = jest.fn(
      async (_url: RequestInfo | URL, _init?: RequestInit) =>
        new Response(JSON.stringify({ access_token: 'jwt' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
    );
    const api = createApiClient({ baseURL: 'https://api.example.test', getToken: () => 'STALE', fetcher });
    const auth = createTempestAuth<{ id: string }>({ baseURL: 'https://api.example.test', storage: null, fetcher });

    await expect(
      exchangeOAuthCallback<{ access_token: string }>(api, 'github', { search: '?code=c1&state=s1' })
    ).resolves.toEqual({ access_token: 'jwt' });
    await exchangeOAuthCallback(auth.api, 'github', { search: '?code=c2&state=s2', prefix: '/api/auth/' });

    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.example.test/auth/oauth/github/callback?code=c1&state=s1');
    expect(init.credentials).toBe('include');
    expect(new Headers(init.headers).get('Authorization')).toBeNull();
    expect(String(fetcher.mock.calls[1]?.[0])).toBe(
      'https://api.example.test/api/auth/oauth/github/callback?code=c2&state=s2'
    );
  });
});
