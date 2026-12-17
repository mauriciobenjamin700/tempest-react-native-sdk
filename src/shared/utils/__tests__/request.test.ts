import { createHttpClient, type HttpError } from '@/shared/utils/request';

const BASE_URL = 'https://api.example.com';

type FetchMock = jest.Mock<Promise<Response>, [string, RequestInit]>;

function jsonResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

function installFetch(
  impl: (url: string, init: RequestInit) => Promise<Response>
): FetchMock {
  const mock: FetchMock = jest.fn(impl);
  globalThis.fetch = mock as unknown as typeof fetch;
  return mock;
}

function headersOf(mock: FetchMock, call = 0): Record<string, string> {
  return mock.mock.calls[call][1].headers as Record<string, string>;
}

function abortError(): DOMException {
  return new DOMException('The operation was aborted.', 'AbortError');
}

function rejectingBodyResponse(
  status: number,
  signal: AbortController
): Response {
  const fail = (): Promise<never> => {
    signal.abort();
    return Promise.reject(abortError());
  };
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: new Headers({ 'content-type': 'application/json' }),
    text: fail,
    json: fail,
    blob: fail,
    arrayBuffer: fail,
  } as unknown as Response;
}

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  jest.useRealTimers();
});

describe('HttpClient URL building', () => {
  test.each([
    [`${BASE_URL}/`, '/users', `${BASE_URL}/users`],
    [BASE_URL, 'users', `${BASE_URL}/users`],
    [`${BASE_URL}/v1//`, '//users', `${BASE_URL}/v1/users`],
    [BASE_URL, '/users', `${BASE_URL}/users`],
  ])('joins %s and %s with exactly one slash', async (base, path, expected) => {
    const fetchMock = installFetch(async () => jsonResponse({}));
    await createHttpClient({ baseURL: base }).get(path);
    expect(fetchMock.mock.calls[0][0]).toBe(expected);
  });

  test('keeps absolute paths untouched and appends query params', async () => {
    const fetchMock = installFetch(async () => jsonResponse({}));
    const client = createHttpClient({ baseURL: `${BASE_URL}/` });
    await client.get('https://other.example.com/a?x=1', {
      params: { y: 2, z: undefined },
    });
    await client.get('/search', { params: { q: 'a b' } });
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://other.example.com/a?x=1&y=2'
    );
    expect(fetchMock.mock.calls[1][0]).toBe(`${BASE_URL}/search?q=a+b`);
  });

  test('keeps the path as-is when there is no baseURL', async () => {
    const fetchMock = installFetch(async () => jsonResponse({}));
    await createHttpClient().get('/users');
    expect(fetchMock.mock.calls[0][0]).toBe('/users');
  });
});

describe('HttpClient Authorization origin gate', () => {
  const auth = {
    getAccessToken: () => 'secret-token',
    refreshAccessToken: async () => undefined,
  };

  test('attaches Authorization to relative and same-origin URLs', async () => {
    const fetchMock = installFetch(async () => jsonResponse({}));
    const client = createHttpClient({ baseURL: BASE_URL, auth });
    await client.get('/me');
    await client.get(`${BASE_URL}/me`);
    expect(headersOf(fetchMock, 0).Authorization).toBe('Bearer secret-token');
    expect(headersOf(fetchMock, 1).Authorization).toBe('Bearer secret-token');
  });

  test('does not attach Authorization to a cross-origin absolute URL', async () => {
    const fetchMock = installFetch(async () => jsonResponse({}));
    const client = createHttpClient({ baseURL: BASE_URL, auth });
    await client.get('https://evil.example.com/collect');
    expect(headersOf(fetchMock).Authorization).toBeUndefined();
  });

  test('does not refresh on a cross-origin 401', async () => {
    installFetch(async () => jsonResponse({ detail: 'nope' }, 401));
    const refreshAccessToken = jest.fn(async () => undefined);
    const client = createHttpClient({
      baseURL: BASE_URL,
      auth: { ...auth, refreshAccessToken },
    });
    await expect(
      client.get('https://evil.example.com/collect')
    ).rejects.toMatchObject({ status: 401 });
    expect(refreshAccessToken).not.toHaveBeenCalled();
  });

  test('attaches Authorization cross-origin when allowCredentialsCrossOrigin is set', async () => {
    const fetchMock = installFetch(async () => jsonResponse({}));
    const client = createHttpClient({
      baseURL: BASE_URL,
      auth,
      allowCredentialsCrossOrigin: true,
    });
    await client.get('https://partner.example.com/data');
    expect(headersOf(fetchMock).Authorization).toBe('Bearer secret-token');
  });
});

describe('HttpClient CSRF origin gate', () => {
  test('captures and sends the CSRF token for same-origin requests', async () => {
    const fetchMock = installFetch(async () =>
      jsonResponse({}, 200, { 'X-CSRF-Token': 'csrf-1' })
    );
    const client = createHttpClient({ baseURL: BASE_URL });
    await client.get('/session');
    await client.post('/items', { a: 1 });
    expect(headersOf(fetchMock, 1)['X-CSRF-Token']).toBe('csrf-1');
  });

  test('ignores a CSRF token returned by a cross-origin response', async () => {
    const fetchMock = installFetch(async () =>
      jsonResponse({}, 200, { 'X-CSRF-Token': 'attacker' })
    );
    const client = createHttpClient({ baseURL: BASE_URL });
    await client.get('https://evil.example.com/x');
    await client.post('/items', { a: 1 });
    expect(headersOf(fetchMock, 1)['X-CSRF-Token']).toBeUndefined();
  });

  test('does not send the CSRF token to a cross-origin URL', async () => {
    const fetchMock = installFetch(async (url) =>
      jsonResponse(
        {},
        200,
        url.startsWith(BASE_URL) ? { 'X-CSRF-Token': 'csrf-1' } : {}
      )
    );
    const client = createHttpClient({ baseURL: BASE_URL });
    await client.get('/session');
    await client.post('https://evil.example.com/items', { a: 1 });
    expect(headersOf(fetchMock, 1)['X-CSRF-Token']).toBeUndefined();
  });
});

describe('HttpClient token refresh', () => {
  test('bounds refreshAccessToken with the request timeout', async () => {
    installFetch(async () => jsonResponse({}, 401));
    const onAuthFailure = jest.fn();
    const client = createHttpClient({
      baseURL: BASE_URL,
      requestTimeoutMs: 30,
      retry: { retries: 0 },
      auth: {
        getAccessToken: () => 'expired',
        refreshAccessToken: () => new Promise<void>(() => undefined),
        onAuthFailure,
      },
    });
    await expect(client.get('/me')).rejects.toMatchObject({
      isTimeoutError: true,
    });
    expect(onAuthFailure).not.toHaveBeenCalled();
  });

  test('does not retry a GET whose shared refresh timed out', async () => {
    const fetchMock = installFetch(async () => jsonResponse({}, 401));
    const refreshAccessToken = jest.fn(() => new Promise<void>(() => undefined));
    const client = createHttpClient({
      baseURL: BASE_URL,
      requestTimeoutMs: 30,
      retry: { retries: 2, baseDelayMs: 1 },
      auth: { getAccessToken: () => 'expired', refreshAccessToken },
    });

    await expect(client.get('/me')).rejects.toMatchObject({
      isTimeoutError: true,
    });
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test('passes an AbortSignal to refreshAccessToken that fires on timeout', async () => {
    installFetch(async () => jsonResponse({}, 401));
    let received: AbortSignal | undefined;
    const client = createHttpClient({
      baseURL: BASE_URL,
      requestTimeoutMs: 20,
      retry: { retries: 0 },
      auth: {
        getAccessToken: () => 'expired',
        refreshAccessToken: (signal?: AbortSignal) => {
          received = signal;
          return new Promise<void>(() => undefined);
        },
      },
    });
    await expect(client.get('/me')).rejects.toBeDefined();
    expect(received?.aborted).toBe(true);
  });

  test('stops waiting for the refresh when the caller aborts', async () => {
    installFetch(async () => jsonResponse({}, 401));
    const controller = new AbortController();
    const client = createHttpClient({
      baseURL: BASE_URL,
      requestTimeoutMs: 200,
      auth: {
        getAccessToken: () => 'expired',
        refreshAccessToken: (signal?: AbortSignal) => {
          setTimeout(() => controller.abort(), 10);
          return new Promise<void>((_, reject) => {
            signal?.addEventListener('abort', () => reject(new Error('aborted')));
          });
        },
      },
    });
    const started = Date.now();
    await expect(
      client.get('/me', { signal: controller.signal })
    ).rejects.toMatchObject({ isCancelledError: true });
    expect(Date.now() - started).toBeLessThan(1_000);
  });

  test('fires onAuthFailure once per failed refresh, not once per waiter', async () => {
    installFetch(async () => jsonResponse({}, 401));
    const onAuthFailure = jest.fn();
    const refreshAccessToken = jest.fn(
      () =>
        new Promise<void>((_, reject) =>
          setTimeout(() => reject(new Error('refresh failed')), 10)
        )
    );
    const client = createHttpClient({
      baseURL: BASE_URL,
      auth: { getAccessToken: () => 'expired', refreshAccessToken, onAuthFailure },
    });
    const results = await Promise.allSettled([
      client.get('/a'),
      client.get('/b'),
      client.get('/c'),
    ]);
    expect(results.every((r) => r.status === 'rejected')).toBe(true);
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(onAuthFailure).toHaveBeenCalledTimes(1);
  });

  test('fires onAuthFailure once when the refresh yields no token', async () => {
    installFetch(async () => jsonResponse({}, 401));
    const onAuthFailure = jest.fn();
    let token: string | undefined = 'expired';
    const client = createHttpClient({
      baseURL: BASE_URL,
      auth: {
        getAccessToken: () => token,
        refreshAccessToken: () =>
          new Promise<void>((resolve) =>
            setTimeout(() => {
              token = undefined;
              resolve();
            }, 10)
          ),
        onAuthFailure,
      },
    });
    const results = await Promise.allSettled([client.get('/a'), client.get('/b')]);
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected']);
    expect(onAuthFailure).toHaveBeenCalledTimes(1);
  });

  test('retries with the refreshed token after a successful refresh', async () => {
    let token = 'expired';
    const fetchMock = installFetch(async (_url, init) => {
      const header = (init.headers as Record<string, string>).Authorization;
      return header === 'Bearer fresh'
        ? jsonResponse({ ok: true })
        : jsonResponse({}, 401);
    });
    const client = createHttpClient({
      baseURL: BASE_URL,
      auth: {
        getAccessToken: () => token,
        refreshAccessToken: async () => {
          token = 'fresh';
        },
      },
    });
    await expect(client.get('/me')).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('HttpClient retry backoff', () => {
  test('aborts the backoff sleep when the caller signal aborts', async () => {
    const fetchMock = installFetch(async () => {
      throw new TypeError('Network request failed');
    });
    const controller = new AbortController();
    const client = createHttpClient({
      baseURL: BASE_URL,
      retry: { retries: 3, baseDelayMs: 10_000 },
    });
    setTimeout(() => controller.abort(), 10);
    const started = Date.now();
    await expect(
      client.get('/flaky', { signal: controller.signal })
    ).rejects.toMatchObject({ isCancelledError: true });
    expect(Date.now() - started).toBeLessThan(1_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test('does not retry when the caller signal is already aborted', async () => {
    const controller = new AbortController();
    const fetchMock = installFetch(async () => {
      controller.abort();
      throw new TypeError('Network request failed');
    });
    const client = createHttpClient({
      baseURL: BASE_URL,
      retry: { retries: 3, baseDelayMs: 1 },
    });
    await expect(
      client.get('/flaky', { signal: controller.signal })
    ).rejects.toMatchObject({ isCancelledError: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('HttpClient body reads', () => {
  test('normalizes an abort while reading a success body', async () => {
    const controller = new AbortController();
    installFetch(async () => rejectingBodyResponse(200, controller));
    const client = createHttpClient({ baseURL: BASE_URL, retry: { retries: 0 } });
    const error = (await client
      .get('/data', { signal: controller.signal })
      .catch((e: unknown) => e)) as HttpError;
    expect(error.isCancelledError).toBe(true);
    expect(error.name).toBe('RequestCancelledError');
  });

  test('normalizes an abort while reading an error body', async () => {
    const controller = new AbortController();
    installFetch(async () => rejectingBodyResponse(500, controller));
    const client = createHttpClient({ baseURL: BASE_URL, retry: { retries: 0 } });
    const error = (await client
      .get('/data', { signal: controller.signal })
      .catch((e: unknown) => e)) as HttpError;
    expect(error.isCancelledError).toBe(true);
  });

  test.each(['auto', 'json'] as const)(
    'returns an empty object for an empty JSON body (responseType %s)',
    async (responseType) => {
      installFetch(
        async () =>
          new Response('', {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
      );
      const client = createHttpClient({ baseURL: BASE_URL });
      await expect(client.get('/empty', { responseType })).resolves.toEqual({});
    }
  );

  test('still parses a non-empty JSON body', async () => {
    installFetch(async () => jsonResponse({ id: 1 }));
    const client = createHttpClient({ baseURL: BASE_URL });
    await expect(client.get('/one', { responseType: 'json' })).resolves.toEqual({
      id: 1,
    });
  });
});
