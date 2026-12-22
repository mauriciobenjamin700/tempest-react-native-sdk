import { QueryClient } from '../client/QueryClient';

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe('QueryClient — invalidateQueries during an in-flight fetch (#93)', () => {
  test('aborts the in-flight fetch and refetches, so its result is never marked fresh', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const first = deferred<string>();
    const signals: AbortSignal[] = [];
    let calls = 0;
    const queryFn = jest.fn(async ({ signal }: { signal: AbortSignal }) => {
      signals.push(signal);
      calls += 1;
      return calls === 1 ? first.promise : 'fresh';
    });
    const unsubscribe = client.subscribe(['items'], () => undefined);

    const initial = client.fetchQuery({ queryKey: ['items'], queryFn });
    await Promise.resolve();
    const invalidated = client.invalidateQueries({ queryKey: ['items'] });
    first.resolve('stale');

    await invalidated;
    expect(queryFn).toHaveBeenCalledTimes(2);
    expect(signals[0]?.aborted).toBe(true);
    expect(client.getQueryData(['items'])).toBe('fresh');
    expect(client.getQueryState(['items']).isInvalidated).toBe(false);
    await expect(initial).resolves.toBe('fresh');
    unsubscribe();
  });

  test('a fetch rejected by the abort hands its callers the refetch result', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    let calls = 0;
    const queryFn = jest.fn(
      ({ signal }: { signal: AbortSignal }) =>
        new Promise<string>((resolve, reject) => {
          calls += 1;
          if (calls > 1) {
            resolve('fresh');
            return;
          }
          signal.addEventListener('abort', () =>
            reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })),
          );
        }),
    );
    const unsubscribe = client.subscribe(['items'], () => undefined);

    const initial = client.fetchQuery({ queryKey: ['items'], queryFn });
    await client.invalidateQueries({ queryKey: ['items'] });

    await expect(initial).resolves.toBe('fresh');
    expect(client.getQueryState(['items']).status).toBe('success');
    unsubscribe();
  });

  test('hands the aborted fetch callers the replacement even when it settled first', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const first = deferred<string>();
    let calls = 0;
    const queryFn = jest.fn(async () => {
      calls += 1;
      return calls === 1 ? first.promise : 'fresh';
    });
    const unsubscribe = client.subscribe(['items'], () => undefined);

    const initial = client.fetchQuery({ queryKey: ['items'], queryFn });
    await Promise.resolve();
    await client.invalidateQueries({ queryKey: ['items'] });
    expect(client.getQueryData(['items'])).toBe('fresh');
    first.resolve('stale');

    await expect(initial).resolves.toBe('fresh');
    expect(client.getQueryData(['items'])).toBe('fresh');
    unsubscribe();
  });
});
