import { createMemoryStorage } from '../../../storage/memoryStorage';
import { SessionSupersededError } from '../with-session';
import {
  InvalidAuthResponseError,
  createTempestAuth,
  defaultParseTokens,
} from '../create-tempest-auth';

type User = { id: string; email: string };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('createTempestAuth', () => {
  it('validates access_token strictly in defaultParseTokens', () => {
    expect(() => defaultParseTokens(null)).toThrow(InvalidAuthResponseError);
    expect(() => defaultParseTokens({})).toThrow(InvalidAuthResponseError);
    expect(() => defaultParseTokens({ access_token: '   ' })).toThrow(InvalidAuthResponseError);
    expect(defaultParseTokens({ access_token: 'tok-1', refresh_token: 'ref-1' })).toEqual({
      token: 'tok-1',
      refreshToken: 'ref-1',
    });
  });

  it('logs in, fetches user, stores refresh token and logs out cleanly', async () => {
    const storage = createMemoryStorage();
    const onSessionEnd = jest.fn();
    const fetcher = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit | undefined]>(
      async (url) => {
        const path = String(url);
        if (path.endsWith('/api/auth/login')) {
          return jsonResponse({ access_token: 'tok-1', refresh_token: 'ref-1' });
        }
        if (path.endsWith('/api/auth/me')) {
          return jsonResponse({ id: 'u1', email: 'a@b.com' });
        }
        return jsonResponse({ ok: true });
      },
    );

    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      mePath: '/api/auth/me',
      logoutPath: '/api/auth/logout',
      storage,
      fetcher,
      onSessionEnd,
    });

    const user = await auth.login({ email: 'a@b.com', password: 'secret' });
    expect(user).toEqual({ id: 'u1', email: 'a@b.com' });
    expect(auth.getToken()).toBe('tok-1');
    expect(await storage.getItem('tempest-auth:refresh-token')).toBe('ref-1');

    await auth.logout();
    expect(auth.getToken()).toBeNull();
    expect(await storage.getItem('tempest-auth:refresh-token')).toBeNull();
    expect(onSessionEnd).toHaveBeenCalledWith('logout');
  });

  it('does not install a half-baked session when parseUser throws (#914)', async () => {
    const storage = createMemoryStorage();
    const fetcher = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit | undefined]>(
      async (url) => {
        if (String(url).endsWith('/api/auth/login')) {
          return jsonResponse({ access_token: 'tok-bad', refresh_token: 'ref-bad' });
        }
        return jsonResponse({ unexpected: true });
      },
    );

    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      mePath: '/api/auth/me',
      storage,
      fetcher,
      parseUser: () => {
        throw new Error('bad user payload');
      },
    });

    await expect(auth.login({ email: 'a@b.com', password: 'x' })).rejects.toThrow('bad user payload');
    expect(auth.getToken()).toBeNull();
    expect(auth.useAuthStore.getState().user).toBeNull();
    expect(await storage.getItem('tempest-auth:refresh-token')).toBeNull();
  });

  it('deduplicates concurrent refresh calls and awaits in-flight refresh on logout (#913)', async () => {
    const storage = createMemoryStorage();
    let resolveRefresh!: (res: Response) => void;
    let markRefreshStarted!: () => void;
    const refreshStarted = new Promise<void>((resolve) => {
      markRefreshStarted = resolve;
    });
    let refreshCalls = 0;
    const logoutBodies: unknown[] = [];

    const fetcher = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit | undefined]>(
      async (url, init) => {
        const path = String(url);
        if (path.endsWith('/api/auth/login')) {
          return jsonResponse({ access_token: 'tok-1', refresh_token: 'ref-1' });
        }
        if (path.endsWith('/api/auth/refresh')) {
          refreshCalls += 1;
          markRefreshStarted();
          return new Promise<Response>((resolve) => {
            resolveRefresh = resolve;
          });
        }
        if (path.endsWith('/api/auth/logout')) {
          logoutBodies.push(init?.body ? JSON.parse(String(init.body)) : null);
          return jsonResponse({ ok: true });
        }
        return jsonResponse({});
      },
    );

    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      logoutPath: '/api/auth/logout',
      storage,
      fetcher,
    });

    await auth.login({ email: 'a@b.com', password: 'x' });
    const p1 = auth.refresh();
    const p2 = auth.refresh();
    const logoutPromise = auth.logout();

    await refreshStarted;
    resolveRefresh(jsonResponse({ access_token: 'tok-2', refresh_token: 'ref-2' }));

    const [t1, t2] = await Promise.all([p1, p2]);
    await logoutPromise;

    expect(refreshCalls).toBe(1);
    expect(t1).toBe('tok-2');
    expect(t2).toBe('tok-2');
    expect(logoutBodies).toEqual([{ refresh_token: 'ref-2' }]);
    expect(auth.getToken()).toBeNull();
  });

  it('keeps session and refresh token on transient 5xx or network refresh failures', async () => {
    const storage = createMemoryStorage();
    let mode: 'ok' | '500' | '401' = 'ok';
    const onSessionEnd = jest.fn();
    const fetcher = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit | undefined]>(
      async (url) => {
        if (String(url).endsWith('/api/auth/login')) {
          return jsonResponse({ access_token: 'tok-1', refresh_token: 'ref-1' });
        }
        if (mode === '500') return jsonResponse({ detail: 'down' }, 500);
        if (mode === '401') return jsonResponse({ detail: 'revoked' }, 401);
        return jsonResponse({ access_token: 'tok-2', refresh_token: 'ref-2' });
      },
    );

    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      storage,
      fetcher,
      onSessionEnd,
    });

    await auth.login({ email: 'a@b.com', password: 'x' });
    mode = '500';
    await expect(auth.refresh()).rejects.toThrow();
    expect(auth.getToken()).toBe('tok-1');
    expect(await storage.getItem('tempest-auth:refresh-token')).toBe('ref-1');
    expect(onSessionEnd).not.toHaveBeenCalled();

    mode = '401';
    await expect(auth.refresh()).rejects.toThrow();
    expect(auth.getToken()).toBeNull();
    expect(await storage.getItem('tempest-auth:refresh-token')).toBeNull();
    expect(onSessionEnd).toHaveBeenCalledWith('refresh-failed');
  });

  it('keeps the rotated session on a transient mePath failure during restore and skips parseUser without mePath', async () => {
    const storage = createMemoryStorage();
    await storage.setItem('tempest-auth:refresh-token', 'ref-1');
    const failMe = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit | undefined]>(
      async (url) => {
        if (String(url).endsWith('/api/auth/refresh')) {
          return jsonResponse({ access_token: 'tok-new', refresh_token: 'ref-2' });
        }
        return jsonResponse({ detail: 'boom' }, 500);
      },
    );

    const authWithMe = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      mePath: '/api/auth/me',
      storage,
      fetcher: failMe,
    });

    expect(await authWithMe.restore()).toBeNull();
    expect(authWithMe.getToken()).toBe('tok-new');
    expect(authWithMe.useAuthStore.getState().user).toBeNull();
    expect(await storage.getItem('tempest-auth:refresh-token')).toBe('ref-2');

    const parseUser = jest.fn();
    const storageNoMe = createMemoryStorage();
    await storageNoMe.setItem('tempest-auth:refresh-token', 'ref-1');
    const authNoMe = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      storage: storageNoMe,
      parseUser,
      fetcher: async () => jsonResponse({ access_token: 'tok-only' }),
    });

    await authNoMe.restore();
    expect(parseUser).not.toHaveBeenCalled();
    expect(authNoMe.getToken()).toBe('tok-only');
  });

  it('aborts login when logout runs concurrently and clears stale refresh token when login omits one', async () => {
    const storage = createMemoryStorage();
    let resolveLogin!: (res: Response) => void;
    let markStarted!: () => void;
    const started = new Promise<void>((resolve) => {
      markStarted = resolve;
    });

    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      storage,
      fetcher: async () => {
        markStarted();
        return new Promise<Response>((resolve) => {
          resolveLogin = resolve;
        });
      },
    });

    const loginPromise = auth.login({ email: 'a@b.com', password: 'x' });
    await started;
    const logoutPromise = auth.logout();
    resolveLogin(jsonResponse({ access_token: 'tok-stale', refresh_token: 'ref-stale' }));

    await expect(loginPromise).rejects.toThrow(SessionSupersededError);
    await logoutPromise;
    expect(auth.getToken()).toBeNull();

    const storage2 = createMemoryStorage();
    await storage2.setItem('tempest-auth:refresh-token', 'old-ref');
    const auth2 = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      storage: storage2,
      fetcher: async () => jsonResponse({ access_token: 'tok-no-ref' }),
    });

    await auth2.login({ email: 'b@b.com', password: 'y' });
    expect(await storage2.getItem('tempest-auth:refresh-token')).toBeNull();
  });

  it('keeps refresh token on offline TypeError during restore', async () => {
    const storage = createMemoryStorage();
    await storage.setItem('tempest-auth:refresh-token', 'ref-offline');
    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      storage,
      fetcher: async () => {
        throw new TypeError('Network request failed');
      },
    });

    expect(await auth.restore()).toBeNull();
    expect(auth.getToken()).toBeNull();
    expect(await storage.getItem('tempest-auth:refresh-token')).toBe('ref-offline');
  });

  it('deduplicates refresh during restore, reports isSessionKnown false, and awaits restore on logout', async () => {
    const storage = createMemoryStorage();
    await storage.setItem('tempest-auth:refresh-token', 'ref-1');
    let resolveRefresh!: (res: Response) => void;
    let markStarted!: () => void;
    const started = new Promise<void>((resolve) => {
      markStarted = resolve;
    });
    let refreshCalls = 0;
    const logoutBodies: unknown[] = [];

    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      logoutPath: '/api/auth/logout',
      storage,
      fetcher: async (url, init) => {
        if (String(url).endsWith('/api/auth/refresh')) {
          refreshCalls += 1;
          markStarted();
          return new Promise<Response>((resolve) => {
            resolveRefresh = resolve;
          });
        }
        logoutBodies.push(init?.body ? JSON.parse(String(init.body)) : null);
        return jsonResponse({ ok: true });
      },
    });

    const restorePromise = auth.restore();
    expect(auth.isSessionKnown()).toBe(false);
    await started;

    const refreshPromise = auth.refresh();
    const logoutPromise = auth.logout();

    resolveRefresh(jsonResponse({ access_token: 'tok-r', refresh_token: 'ref-r' }));
    await Promise.all([restorePromise, refreshPromise, logoutPromise]);

    expect(refreshCalls).toBe(1);
    expect(logoutBodies).toEqual([{ refresh_token: 'ref-r' }]);
    expect(auth.getToken()).toBeNull();
    expect(auth.isSessionKnown()).toBe(true);
  });

  it('clears the session when mePath answers 401 during restore', async () => {
    const storage = createMemoryStorage();
    await storage.setItem('tempest-auth:refresh-token', 'ref-1');
    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      mePath: '/api/auth/me',
      storage,
      fetcher: async (url) => {
        if (String(url).endsWith('/api/auth/refresh')) {
          return jsonResponse({ access_token: 'tok-new', refresh_token: 'ref-2' });
        }
        return jsonResponse({ detail: 'nope' }, 401);
      },
    });

    expect(await auth.restore()).toBeNull();
    expect(auth.getToken()).toBeNull();
    expect(await storage.getItem('tempest-auth:refresh-token')).toBeNull();
  });

  it('retries a request that hits 401 during restore with the restored token', async () => {
    const storage = createMemoryStorage();
    await storage.setItem('tempest-auth:refresh-token', 'ref-1');
    let releaseRefresh!: () => void;
    const refreshGate = new Promise<void>((resolve) => {
      releaseRefresh = resolve;
    });
    let refreshCalls = 0;
    const authHeaders: (string | null)[] = [];

    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      mePath: '/api/auth/me',
      storage,
      fetcher: async (url, init) => {
        const path = String(url);
        if (path.endsWith('/api/auth/refresh')) {
          refreshCalls += 1;
          await refreshGate;
          return jsonResponse({ access_token: 'tok-new', refresh_token: 'ref-2' });
        }
        if (path.endsWith('/api/auth/me')) {
          return jsonResponse({ id: 'u1', email: 'a@b.com' });
        }
        const header = new Headers(init?.headers).get('Authorization');
        authHeaders.push(header);
        return header === 'Bearer tok-new'
          ? jsonResponse({ items: [] })
          : jsonResponse({ detail: 'expired' }, 401);
      },
    });
    auth.useAuthStore.getState().setToken('tok-stale');

    const restorePromise = auth.restore();
    const requestPromise = auth.api.get<{ items: unknown[] }>('/api/items');
    releaseRefresh();

    await expect(requestPromise).resolves.toEqual({ items: [] });
    expect(await restorePromise).toEqual({ id: 'u1', email: 'a@b.com' });
    expect(refreshCalls).toBe(1);
    expect(authHeaders).toEqual(['Bearer tok-stale', 'Bearer tok-new']);
    expect(auth.getToken()).toBe('tok-new');
    expect(await storage.getItem('tempest-auth:refresh-token')).toBe('ref-2');
  });
});
