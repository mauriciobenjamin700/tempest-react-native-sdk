import { createAppErrorReporter } from '../appErrorReporter';

let networkListener: ((state: { isConnected?: boolean }) => void) | null = null;
const mockRemove = jest.fn();

jest.mock('expo-network', () => ({
  addNetworkStateListener: (listener: (state: { isConnected?: boolean }) => void) => {
    networkListener = listener;
    return { remove: mockRemove };
  },
}));

const ENDPOINT = 'https://api.example.test/api/app-errors';

type FakeResponse = {
  ok: boolean;
  status: number;
  headers: { get: (name: string) => string | null };
};

function answer(status: number, headers: Record<string, string> = {}): FakeResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name: string) => headers[name] ?? null },
  };
}

function fetchReturning(...statuses: number[]) {
  const queue = [...statuses];
  return jest.fn(async (_url: string, _init: RequestInit) => answer(queue.shift() ?? 201));
}

function bodies(mock: jest.Mock): Record<string, unknown>[] {
  return mock.mock.calls.map(([, init]) => JSON.parse((init as RequestInit).body as string));
}

describe('createAppErrorReporter', () => {
  afterEach(() => {
    networkListener = null;
  });

  it('sends the described error with the device facts of the moment it was raised', async () => {
    const fetchMock = fetchReturning(201);
    let version = '1.4.0';
    const reporter = createAppErrorReporter({
      endpoint: ENDPOINT,
      fetch: fetchMock as unknown as typeof fetch,
      storage: null,
      autoFlush: false,
      device: () => ({ platform: 'android', app_version: version }),
    });
    reporter.report(new Error('crop failed'), { step: 'crop' });
    version = '1.5.0';
    const result = await reporter.flush();
    expect(result).toEqual({ sent: 1, dropped: 0, pending: 0, retryAfterMs: null });
    const [body] = bodies(fetchMock);
    expect(body.code).toBe('Error');
    expect(body.app_version).toBe('1.4.0');
    expect(String(body.message)).toContain('context: {"step":"crop"}');
    reporter.dispose();
  });

  it('keeps reports on 5xx, drops on a permanent 4xx and pauses on 429', async () => {
    const fetchMock = fetchReturning(503, 422, 201, 429);
    const reporter = createAppErrorReporter({
      endpoint: ENDPOINT,
      fetch: fetchMock as unknown as typeof fetch,
      storage: null,
      autoFlush: false,
    });
    reporter.report(new Error('a'));
    reporter.report(new Error('b'));
    expect((await reporter.flush()).pending).toBe(2);
    expect(await reporter.flush()).toMatchObject({ sent: 1, dropped: 1, pending: 0 });
    reporter.report(new Error('c'));
    const paused = await reporter.flush();
    expect(paused.pending).toBe(1);
    expect(paused.retryAfterMs).toBe(60_000);
    reporter.dispose();
  });

  it('folds identical reports and marks how many times they repeated', async () => {
    const fetchMock = fetchReturning(201);
    const reporter = createAppErrorReporter({
      endpoint: ENDPOINT,
      fetch: fetchMock as unknown as typeof fetch,
      storage: null,
      autoFlush: false,
    });
    const error = new Error('loop');
    error.stack = 'stack';
    reporter.report(error);
    reporter.report(error);
    expect(reporter.pending()).toHaveLength(1);
    await reporter.flush();
    expect(String(bodies(fetchMock)[0].message)).toMatch(/^\[repeated 2×\]/);
    reporter.dispose();
  });

  it('never sends a report with a bearer other than the one it was raised under', async () => {
    const fetchMock = fetchReturning(201, 201);
    let token = 'token-a';
    const reporter = createAppErrorReporter({
      endpoint: ENDPOINT,
      fetch: fetchMock as unknown as typeof fetch,
      storage: null,
      autoFlush: false,
      getToken: () => token,
      device: () => ({ device_id: 'device-1' }),
    });
    reporter.report(new Error('raised by A'));
    token = 'token-b';
    reporter.report(new Error('raised by B'));
    await reporter.flush();
    const headers = fetchMock.mock.calls.map(([, init]) => init.headers as Record<string, string>);
    expect(headers[0].Authorization).toBeUndefined();
    expect(bodies(fetchMock)[0].device_id).toBeUndefined();
    expect(headers[1].Authorization).toBe('Bearer token-b');
    expect(bodies(fetchMock)[1].device_id).toBe('device-1');
    reporter.dispose();
  });

  it('flushes when expo-network reports the device back online and unsubscribes on dispose', async () => {
    const fetchMock = fetchReturning(503, 201);
    const reporter = createAppErrorReporter({
      endpoint: ENDPOINT,
      fetch: fetchMock as unknown as typeof fetch,
      storage: null,
    });
    reporter.report(new Error('offline'));
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(reporter.pending()).toHaveLength(1);
    networkListener?.({ isConnected: false });
    networkListener?.({ isConnected: true });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(reporter.pending()).toHaveLength(0);
    reporter.dispose();
    expect(mockRemove).toHaveBeenCalled();
  });

  it('persists the queue through a synchronous storage', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    };
    const first = createAppErrorReporter({ endpoint: ENDPOINT, storage, autoFlush: false });
    first.report(new Error('kept'));
    const second = createAppErrorReporter({ endpoint: ENDPOINT, storage, autoFlush: false });
    expect(second.pending()[0].report.message).toContain('Error: kept');
    second.clear();
    expect(store.size).toBe(0);
    first.dispose();
    second.dispose();
  });
});
