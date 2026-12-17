import { QueryClient, runWithRetry } from '../client/QueryClient';

describe('QueryClient lifecycle', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  test('clear() with a mounted observer resets the key without calling queryFn', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const queryFn = jest.fn(async () => 'data');
    const unsubscribe = client.subscribe(['me'], () => undefined);
    await client.fetchQuery({ queryKey: ['me'], queryFn });
    client.clear();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(client.getQueryData(['me'])).toBeUndefined();
    expect(client.getQueryState(['me']).status).toBe('pending');
    unsubscribe();
  });

  test('removeQueries does not refetch keys whose observers are all disabled', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const queryFn = jest.fn(async () => 'data');
    client.subscribe(['me'], () => undefined, false);
    await client.fetchQuery({ queryKey: ['me'], queryFn });
    client.clear();
    await Promise.resolve();
    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(client.getQueryState(['me']).status).toBe('pending');
  });

  test('invalidateQueries skips keys observed only by disabled observers', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const queryFn = jest.fn(async () => 'data');
    client.subscribe(['off'], () => undefined, false);
    await client.fetchQuery({ queryKey: ['off'], queryFn });
    await client.invalidateQueries({ queryKey: ['off'] });
    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(client.isStale(['off'])).toBe(true);
    client.subscribe(['off'], () => undefined, true);
    await client.invalidateQueries({ queryKey: ['off'] });
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  test('runWithRetry stops waiting and never retries once the signal aborts', async () => {
    jest.useFakeTimers();
    const controller = new AbortController();
    const failure = new Error('down');
    const attempt = jest.fn(async () => {
      throw failure;
    });
    const run = runWithRetry(attempt, 3, 30_000, controller.signal);
    const settled = run.catch((error: unknown) => error);
    await Promise.resolve();
    await Promise.resolve();
    controller.abort();
    await expect(settled).resolves.toBe(failure);
    jest.advanceTimersByTime(60_000);
    await Promise.resolve();
    expect(attempt).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  test('garbage collection of a removed entry never deletes its replacement', async () => {
    jest.useFakeTimers();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 1000 } } });
    let resolve: (value: string) => void = () => undefined;
    const pending = client.prefetchQuery({ queryKey: ['k'], queryFn: () => new Promise<string>((done) => (resolve = done)) });
    client.removeQueries({ queryKey: ['k'] });
    resolve('late');
    await pending;
    const unsubscribe = client.subscribe(['k'], () => undefined);
    client.setQueryData(['k'], 42);
    jest.advanceTimersByTime(5000);
    expect(client.getQueryData(['k'])).toBe(42);
    unsubscribe();
  });

  test('unobserved entries are collected after gcTime', () => {
    jest.useFakeTimers();
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: 1000 } } });
    const unsubscribe = client.subscribe(['k'], () => undefined);
    client.setQueryData(['k'], 1);
    unsubscribe();
    jest.advanceTimersByTime(999);
    expect(client.getQueryData(['k'])).toBe(1);
    jest.advanceTimersByTime(1);
    expect(client.getQueryData(['k'])).toBeUndefined();
  });

  test('runWithRetry waits the exponential default delay between attempts', async () => {
    jest.useFakeTimers();
    const fn = jest.fn().mockRejectedValueOnce(new Error('a')).mockRejectedValueOnce(new Error('b')).mockResolvedValue('ok');
    const result = runWithRetry(fn, 2, undefined);
    await jest.advanceTimersByTimeAsync(0);
    expect(fn).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(999);
    expect(fn).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(fn).toHaveBeenCalledTimes(2);
    await jest.advanceTimersByTimeAsync(2000);
    expect(fn).toHaveBeenCalledTimes(3);
    await expect(result).resolves.toBe('ok');
  });

  test('runWithRetry uses a retryDelay function with the failure count', async () => {
    const retryDelay = jest.fn(() => 0);
    const fn = jest.fn().mockRejectedValueOnce(new Error('a')).mockResolvedValue('ok');
    await expect(runWithRetry(fn, true, retryDelay)).resolves.toBe('ok');
    expect(retryDelay).toHaveBeenCalledWith(1);
  });
});
