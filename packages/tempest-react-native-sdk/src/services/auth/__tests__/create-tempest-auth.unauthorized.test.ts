import { createMemoryStorage } from '../../../storage/memoryStorage';
import { createTempestAuth } from '../create-tempest-auth';

type User = { id: string; email: string };
type RefreshMode = 'network' | 'invalid' | '400' | '401' | '404' | '408' | '422' | '429' | '500' | '503';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function signedInAuth(mode: RefreshMode) {
  const storage = createMemoryStorage();
  const onSessionEnd = jest.fn();
  const fetcher = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit | undefined]>(
    async (url) => {
      const path = String(url);
      if (path.endsWith('/api/auth/login')) {
        return jsonResponse({ access_token: 'tok-1', refresh_token: 'ref-1' });
      }
      if (path.endsWith('/api/auth/refresh')) {
        if (mode === 'network') throw new TypeError('Network request failed');
        if (mode === 'invalid') return jsonResponse({ unexpected: true });
        return jsonResponse({ detail: 'refresh failed' }, Number(mode));
      }
      return jsonResponse({ detail: 'expired' }, 401);
    },
  );
  const auth = createTempestAuth<User>({
    baseURL: 'https://api.example.com',
    storage,
    fetcher,
    onSessionEnd,
  });
  await auth.login({ email: 'a@b.com', password: 'x' });
  return { auth, storage, onSessionEnd };
}

describe('createTempestAuth — 401 with a failing refresh (#93)', () => {
  it.each<RefreshMode>(['network', '408', '429', '500', '503'])(
    'keeps the session and surfaces the original 401 when the refresh fails transiently (%s)',
    async (mode) => {
      const { auth, storage, onSessionEnd } = await signedInAuth(mode);

      await expect(auth.api.get('/api/items')).rejects.toMatchObject({ status: 401 });
      await Promise.resolve();

      expect(auth.getToken()).toBe('tok-1');
      expect(await storage.getItem('tempest-auth:refresh-token')).toBe('ref-1');
      expect(onSessionEnd).not.toHaveBeenCalled();
    },
  );

  it.each<RefreshMode>(['400', '401', '404', '422', 'invalid'])(
    'ends the session when the refresh itself is rejected (%s)',
    async (mode) => {
      const { auth, storage, onSessionEnd } = await signedInAuth(mode);

      await expect(auth.api.get('/api/items')).rejects.toMatchObject({ status: 401 });

      expect(auth.getToken()).toBeNull();
      expect(await storage.getItem('tempest-auth:refresh-token')).toBeNull();
      expect(onSessionEnd).toHaveBeenCalledWith('refresh-failed');
    },
  );
});

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function bearer(init: RequestInit | undefined): string | null {
  return new Headers(init?.headers).get('Authorization');
}

describe('createTempestAuth — transient marker and replays (#93)', () => {
  it('ends the session when a replay with a fresh token gets 401 after a concurrent transient refresh failure', async () => {
    const storage = createMemoryStorage();
    const onSessionEnd = jest.fn();
    const slowFirst = deferred<Response>();
    const slowReplay = deferred<Response>();
    let refreshCalls = 0;
    const fetcher = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit | undefined]>(
      async (url, init) => {
        const path = String(url);
        if (path.endsWith('/api/auth/login')) {
          return jsonResponse({ access_token: 'tok-1', refresh_token: 'ref-1' });
        }
        if (path.endsWith('/api/auth/refresh')) {
          refreshCalls += 1;
          if (refreshCalls === 1) return jsonResponse({ access_token: 'tok-2', refresh_token: 'ref-2' });
          throw new TypeError('Network request failed');
        }
        if (path.endsWith('/api/a')) return slowFirst.promise;
        if (bearer(init) === 'Bearer tok-2') return slowReplay.promise;
        return jsonResponse({ detail: 'expired' }, 401);
      },
    );
    const auth = createTempestAuth<User>({
      baseURL: 'https://api.example.com',
      storage,
      fetcher,
      onSessionEnd,
    });
    await auth.login({ email: 'a@b.com', password: 'x' });

    const first = auth.api.get('/api/a');
    const replayed = auth.api.get('/api/b');
    await new Promise((done) => setTimeout(done, 0));
    expect(auth.getToken()).toBe('tok-2');

    slowFirst.resolve(jsonResponse({ detail: 'expired' }, 401));
    await expect(first).rejects.toMatchObject({ status: 401 });
    expect(auth.getToken()).toBe('tok-2');
    expect(onSessionEnd).not.toHaveBeenCalled();

    slowReplay.resolve(jsonResponse({ detail: 'revoked' }, 401));
    await expect(replayed).rejects.toMatchObject({ status: 401 });
    await new Promise((done) => setTimeout(done, 0));
    expect(auth.getToken()).toBeNull();
    expect(onSessionEnd).toHaveBeenCalledWith('unauthorized');
  });
});
