import { createMemoryStorage } from '../../../storage/memoryStorage';
import { SessionSupersededError, withSession } from '../with-session';
import { InvalidAuthResponseError, createTempestAuth } from '../create-tempest-auth';

type User = { id: string; email: string };
type Fetcher = jest.Mock<Promise<Response>, [RequestInfo | URL, RequestInit | undefined]>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function routes(handlers: Record<string, (init: RequestInit | undefined) => Promise<Response>>): Fetcher {
  return jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit | undefined]>(async (url, init) => {
    const path = new URL(String(url)).pathname;
    const handler = handlers[path];
    return handler ? handler(init) : jsonResponse({}, 404);
  });
}

describe('createTempestAuth().setSession', () => {
  it('installs tokens obtained outside login(), persists the refresh token and notifies subscribers', async () => {
    const storage = createMemoryStorage();
    const auth = createTempestAuth<User>({ baseURL: 'https://api.example.com', storage, fetcher: routes({}) });
    const listener = jest.fn();
    auth.useAuthStore.subscribe(listener);

    const user = await auth.setSession({
      token: 'oauth-token',
      refreshToken: 'oauth-refresh',
      user: { id: 'u1', email: 'a@b.com' },
    });

    expect(user).toEqual({ id: 'u1', email: 'a@b.com' });
    expect(auth.getToken()).toBe('oauth-token');
    expect(auth.useAuthStore.getState().user).toEqual({ id: 'u1', email: 'a@b.com' });
    expect(auth.useAuthStore.getState().isAuthenticated).toBe(true);
    expect(await storage.getItem('tempest-auth:refresh-token')).toBe('oauth-refresh');
    expect(listener).toHaveBeenCalled();
  });

  it('fetches the user from mePath with the new token when none is given', async () => {
    const fetcher = routes({
      '/api/auth/me': async () => jsonResponse({ id: 'u2', email: 'm@b.com' }),
    });
    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      mePath: '/api/auth/me',
      storage: null,
      fetcher,
    });

    const user = await auth.setSession({ token: 'magic-token' });

    expect(user).toEqual({ id: 'u2', email: 'm@b.com' });
    expect(auth.useAuthStore.getState().user).toEqual({ id: 'u2', email: 'm@b.com' });
    const [, init] = fetcher.mock.calls[0] ?? [];
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer magic-token');
  });

  it('installs only the token when there is no user and no mePath', async () => {
    const parseUser = jest.fn();
    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      storage: null,
      fetcher: routes({}),
      parseUser,
    });

    await expect(auth.setSession({ token: 'tok' })).resolves.toBeNull();
    expect(auth.getToken()).toBe('tok');
    expect(parseUser).not.toHaveBeenCalled();
  });

  it('installs nothing when the mePath fetch fails, and rejects an empty token', async () => {
    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      mePath: '/api/auth/me',
      storage: null,
      fetcher: routes({ '/api/auth/me': async () => jsonResponse({ detail: 'no' }, 401) }),
    });

    await expect(auth.setSession({ token: 'tok', refreshToken: 'ref' })).rejects.toBeTruthy();
    expect(auth.getToken()).toBeNull();
    await expect(auth.setSession({ token: '  ' })).rejects.toBeInstanceOf(InvalidAuthResponseError);
  });

  it('replaces the refresh token of a previous login and drops it when the new session has none', async () => {
    const storage = createMemoryStorage();
    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      storage,
      fetcher: routes({
        '/api/auth/login': async () => jsonResponse({ access_token: 'pw', refresh_token: 'pw-ref' }),
      }),
    });
    await auth.login({ email: 'a@b.com', password: 'x' });

    await auth.setSession({ token: 'oauth' });

    expect(auth.getToken()).toBe('oauth');
    expect(await storage.getItem('tempest-auth:refresh-token')).toBeNull();
  });

  it('wins over a refresh that was in flight when it was called', async () => {
    const storage = createMemoryStorage();
    const onSessionEnd = jest.fn();
    const refreshAnswer = deferred<Response>();
    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      storage,
      onSessionEnd,
      fetcher: routes({
        '/api/auth/login': async () => jsonResponse({ access_token: 'old', refresh_token: 'old-ref' }),
        '/api/auth/refresh': () => refreshAnswer.promise,
      }),
    });
    await auth.login({ email: 'a@b.com', password: 'x' });

    const refreshing = auth.refresh();
    await Promise.resolve();
    await auth.setSession({ token: 'oauth', refreshToken: 'oauth-ref' });
    refreshAnswer.resolve(jsonResponse({ access_token: 'old-rotated', refresh_token: 'old-ref-2' }));

    await expect(refreshing).rejects.toBeInstanceOf(SessionSupersededError);
    expect(auth.getToken()).toBe('oauth');
    expect(await storage.getItem('tempest-auth:refresh-token')).toBe('oauth-ref');
    expect(onSessionEnd).not.toHaveBeenCalled();
  });

  it('is superseded by a logout that happens while the user loads', async () => {
    const me = deferred<Response>();
    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      mePath: '/api/auth/me',
      storage: null,
      fetcher: routes({ '/api/auth/me': () => me.promise }),
    });

    const installing = auth.setSession({ token: 'tok' });
    expect(auth.isSessionKnown()).toBe(false);
    await auth.logout();
    me.resolve(jsonResponse({ id: 'u1', email: 'a@b.com' }));

    await expect(installing).rejects.toBeInstanceOf(SessionSupersededError);
    expect(auth.getToken()).toBeNull();
    expect(auth.isSessionKnown()).toBe(true);
  });
});

describe('createTempestAuth().sessionKey', () => {
  it('is null signed out, stable across rotations and new for every session', async () => {
    let refreshes = 0;
    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      storage: null,
      fetcher: routes({
        '/api/auth/login': async () => jsonResponse({ access_token: 'a', refresh_token: 'a-ref' }),
        '/api/auth/refresh': async () => {
          refreshes += 1;
          return jsonResponse({ access_token: `a-${refreshes}`, refresh_token: `a-ref-${refreshes}` });
        },
      }),
    });

    expect(auth.sessionKey()).toBeNull();
    await auth.login({ email: 'a@b.com', password: 'x' });
    const first = auth.sessionKey();
    expect(first).toEqual(expect.any(String));

    await auth.refresh();
    expect(auth.getToken()).toBe('a-1');
    expect(auth.sessionKey()).toBe(first);

    await auth.setSession({ token: 'b' });
    const second = auth.sessionKey();
    expect(second).toEqual(expect.any(String));
    expect(second).not.toBe(first);

    await auth.logout();
    expect(auth.sessionKey()).toBeNull();
    await auth.login({ email: 'a@b.com', password: 'x' });
    expect(auth.sessionKey()).not.toBe(first);
    expect(auth.sessionKey()).not.toBe(second);
  });

  it('serves as the scope of withSession', async () => {
    const auth = createTempestAuth<User>({ baseURL: 'https://api.example.com', storage: null, fetcher: routes({}) });
    await auth.setSession({ token: 'a' });
    const slow = deferred<string>();
    const guarded = withSession(auth, () => slow.promise);

    const running = guarded();
    await auth.setSession({ token: 'b' });
    slow.resolve('data of a');

    await expect(running).rejects.toBeInstanceOf(SessionSupersededError);
  });
});
