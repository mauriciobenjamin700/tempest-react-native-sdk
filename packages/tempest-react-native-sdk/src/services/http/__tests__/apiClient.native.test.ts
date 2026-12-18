import { createApiClient } from '../apiClient';
import { isAbortLikeError, SessionSupersededError, TempestApiError } from '../errors';
import { parseResponse } from '../parseResponse';

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('createApiClient on the native transport', () => {
  it('hands the real 401 response to onUnauthorized', async () => {
    const fetcher = jest.fn().mockResolvedValue(json({ detail: 'expirou' }, 401));
    const onUnauthorized = jest.fn(async (response: Response) => {
      expect(await response.json()).toEqual({ detail: 'expirou' });
    });
    const api = createApiClient({
      baseURL: 'https://api.example.com',
      getToken: () => 't',
      onUnauthorized,
      fetcher,
    });
    await expect(api.get('/me')).rejects.toMatchObject({ status: 401, detail: 'expirou' });
    expect(onUnauthorized).toHaveBeenCalledWith(expect.any(Response), { token: 't', epoch: null });
  });

  it('shares one refresh between concurrent 401s and replays each request', async () => {
    let token = 'old';
    const fetcher = jest.fn(async (_url: string, init: RequestInit) =>
      (init.headers as Record<string, string>).Authorization === 'Bearer new'
        ? json({ ok: true })
        : json({}, 401)
    );
    const refresh = jest.fn(async () => {
      token = 'new';
    });
    const api = createApiClient({
      baseURL: 'https://api.example.com',
      getToken: () => token,
      refresh,
      fetcher: fetcher as unknown as typeof fetch,
    });
    await expect(Promise.all([api.get('/a'), api.get('/b')])).resolves.toEqual([
      { ok: true },
      { ok: true },
    ]);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('sends static headers and X-Request-ID only where they belong', async () => {
    const fetcher = jest.fn(async (_url: string, _init: RequestInit) => json({}));
    const api = createApiClient({
      baseURL: 'https://api.example.com',
      prefix: '/v1',
      headers: { 'X-Tenant': 'acme' },
      requestId: () => 'req-1',
      fetcher: fetcher as unknown as typeof fetch,
    });
    await api.get('/users', { params: { q: 'a b' } });
    await api.get('https://cdn.example.org/file');
    const [firstUrl, firstInit] = fetcher.mock.calls[0];
    expect(firstUrl).toBe('https://api.example.com/v1/users?q=a+b');
    expect(firstInit.headers).toMatchObject({ 'X-Tenant': 'acme', 'X-Request-ID': 'req-1' });
    expect(fetcher.mock.calls[1][1].headers).not.toHaveProperty('X-Tenant');
  });

  it('turns a timeout into a status 0 TempestApiError', async () => {
    const fetcher = jest.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () =>
            reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
          );
        })
    );
    const api = createApiClient({
      baseURL: 'https://api.example.com',
      timeout: 10,
      fetcher: fetcher as unknown as typeof fetch,
    });
    const error = await api.get('/slow').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(TempestApiError);
    expect(error).toMatchObject({ status: 0 });
  });

  it('rethrows a caller abort as an abort-like error', async () => {
    const controller = new AbortController();
    const fetcher = jest.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          if (init.signal?.aborted) reject(Object.assign(new Error('aborted'), { name: 'AbortError' }));
          init.signal?.addEventListener('abort', () =>
            reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
          );
        })
    );
    const api = createApiClient({
      baseURL: 'https://api.example.com',
      fetcher: fetcher as unknown as typeof fetch,
    });
    const pending = api.get('/x', { signal: controller.signal }).catch((caught: unknown) => caught);
    controller.abort();
    expect(isAbortLikeError(await pending)).toBe(true);
  });

  it('retries idempotent requests only when retry is on', async () => {
    const fetcher = jest
      .fn()
      .mockResolvedValueOnce(json({}, 503))
      .mockResolvedValue(json({ ok: 1 }));
    const api = createApiClient({ baseURL: 'https://api.example.com', fetcher });
    await expect(api.get('/x')).rejects.toMatchObject({ status: 503 });
    await expect(api.get('/x', { retry: { initialDelay: 1 } })).resolves.toEqual({ ok: 1 });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('throws SessionSupersededError when the session epoch moves mid-request', async () => {
    let epoch = 1;
    const fetcher = jest.fn(async () => {
      epoch = 2;
      return json({ ok: true });
    });
    const api = createApiClient({
      baseURL: 'https://api.example.com',
      getToken: () => 't',
      getSessionEpoch: () => epoch,
      fetcher: fetcher as unknown as typeof fetch,
    });
    await expect(api.get('/me')).rejects.toBeInstanceOf(SessionSupersededError);
  });

  it('logs each exchange through the logger', async () => {
    const logger = { debug: jest.fn(), warn: jest.fn() };
    const fetcher = jest.fn().mockResolvedValueOnce(json({})).mockResolvedValueOnce(json({}, 500));
    const api = createApiClient({ baseURL: 'https://api.example.com', logger, fetcher });
    await api.get('/ok');
    await api.get('/fail').catch(() => undefined);
    expect(logger.debug).toHaveBeenCalledWith('GET /ok → 200', expect.any(Object));
    expect(logger.warn).toHaveBeenCalledWith('GET /fail → 500', expect.any(Object));
  });
});

describe('parseResponse', () => {
  const schema = {
    safeParse: (value: unknown) =>
      typeof value === 'number'
        ? { success: true as const, data: value }
        : {
            success: false as const,
            error: { issues: [{ path: ['id'], message: 'expected number' }] },
          },
  };

  it('returns the parsed data or throws with the drifted path', () => {
    expect(parseResponse(schema, 3, 'GET /x')).toBe(3);
    expect(() => parseResponse(schema, 'x', 'GET /x')).toThrow(
      /Contract drift on GET \/x:\n  - id: expected number/
    );
  });
});
