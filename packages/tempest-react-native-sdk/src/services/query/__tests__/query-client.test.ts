import { TempestApiError } from '../../http/errors';

import { QueryClient } from '../client/QueryClient';
import { hashKey, matchesKey } from '../client/hashKey';
import { createQueryClient } from '../createQueryClient';
import { createQueryKeys } from '../createQueryKeys';
import { removeById, upsertById } from '../optimistic';
import { emptyOffsetPage, isCursorPage, isOffsetPage } from '../pagination';
import { shouldRetryQuery } from '../retryPolicy';

describe('QueryClient', () => {
  test('dedupes concurrent fetches and serves fresh data from cache', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: false } } });
    const queryFn = jest.fn(async () => 'data');
    const [a, b] = await Promise.all([
      client.fetchQuery({ queryKey: ['k'], queryFn }),
      client.fetchQuery({ queryKey: ['k'], queryFn }),
    ]);
    expect([a, b]).toEqual(['data', 'data']);
    await client.fetchQuery({ queryKey: ['k'], queryFn });
    expect(queryFn).toHaveBeenCalledTimes(1);
    await client.invalidateQueries({ queryKey: ['k'] });
    expect(client.isStale(['k'])).toBe(true);
    await client.fetchQuery({ queryKey: ['k'], queryFn });
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  test('retries with the policy and records the error', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: 1, retryDelay: 0 } } });
    const queryFn = jest.fn(async () => {
      throw new Error('boom');
    });
    await expect(client.fetchQuery({ queryKey: ['x'], queryFn })).rejects.toThrow('boom');
    expect(queryFn).toHaveBeenCalledTimes(2);
    expect(client.getQueryState(['x']).status).toBe('error');
  });

  test('setQueryData, removeQueries and partial key matching', () => {
    const client = new QueryClient();
    client.setQueryData(['users', 1], { id: 1 });
    client.setQueryData(['users', 2], { id: 2 });
    client.setQueryData<number>(['count'], (current) => (current ?? 0) + 1);
    expect(client.getQueryData(['count'])).toBe(1);
    client.removeQueries({ queryKey: ['users'] });
    expect(client.getQueryData(['users', 1])).toBeUndefined();
    expect(client.getQueryData(['count'])).toBe(1);
    expect(hashKey([{ b: 1, a: 2 }])).toBe(hashKey([{ a: 2, b: 1 }]));
    expect(matchesKey(['a', 'b'], ['a'])).toBe(true);
    expect(matchesKey(['a', 'b'], ['a'], true)).toBe(false);
  });

  test('cancelQueries aborts the signal of the running fetch', async () => {
    const client = new QueryClient();
    let signal: AbortSignal | undefined;
    const pending = client.fetchQuery({
      queryKey: ['slow'],
      queryFn: (context) => {
        signal = context.signal;
        return new Promise<string>(() => undefined);
      },
    });
    void pending.catch(() => undefined);
    await client.cancelQueries({ queryKey: ['slow'] });
    expect(signal?.aborted).toBe(true);
    expect(client.getQueryState(['slow']).fetchStatus).toBe('idle');
  });
});

describe('query helpers', () => {
  test('createQueryClient applies the SDK defaults', () => {
    const client = createQueryClient({ queries: { staleTime: 1 } });
    expect(client.defaultOptions.queries?.staleTime).toBe(1);
    expect(client.defaultOptions.queries?.retry).toBe(shouldRetryQuery);
    expect(client.defaultOptions.mutations?.retry).toBe(0);
  });

  test('shouldRetryQuery retries once, and never a 4xx', () => {
    expect(shouldRetryQuery(1, new Error('net'))).toBe(true);
    expect(shouldRetryQuery(2, new Error('net'))).toBe(false);
    expect(shouldRetryQuery(1, new TempestApiError({ status: 404, detail: '' }))).toBe(false);
    expect(shouldRetryQuery(1, new TempestApiError({ status: 503, detail: '' }))).toBe(true);
  });

  test('createQueryKeys prefixes every key with the scope', () => {
    const keys = createQueryKeys('users', { list: (page: number) => ['list', page] as const, me: ['me'] as const });
    expect(keys.all).toEqual(['users']);
    expect(keys.list(2)).toEqual(['users', 'list', 2]);
    expect(keys.me).toEqual(['users', 'me']);
  });

  test('optimistic updaters and pagination guards', () => {
    const upsert = upsertById<{ id: number; name: string }>();
    expect(upsert([{ id: 1, name: 'a' }], { id: 1, name: 'b' })).toEqual([{ id: 1, name: 'b' }]);
    expect(upsert(undefined, { id: 2, name: 'c' })).toEqual([{ id: 2, name: 'c' }]);
    expect(removeById<{ id: number }>()([{ id: 1 }, { id: 2 }], { id: 1 })).toEqual([{ id: 2 }]);
    expect(isOffsetPage(emptyOffsetPage(10))).toBe(true);
    expect(isCursorPage({ items: [], has_more: false, next_cursor: null, limit: 1 })).toBe(true);
  });
});
