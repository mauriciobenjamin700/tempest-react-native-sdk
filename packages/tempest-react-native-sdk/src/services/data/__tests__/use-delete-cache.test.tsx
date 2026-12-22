import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { QueryClient } from '../../query/client/QueryClient';
import { QueryProvider } from '../../query/QueryProvider';
import type { DataProvider } from '../createDataProvider';
import { TempestDataProvider } from '../TempestDataProvider';
import { oneQueryKey, useDelete, useDeleteMany } from '../useResource';

function setup(provider: Partial<DataProvider>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryProvider client={client}>
      <TempestDataProvider provider={provider as DataProvider}>{children}</TempestDataProvider>
    </QueryProvider>
  );
  client.setQueryData(oneQueryKey('users', 1), { id: 1 });
  client.setQueryData(oneQueryKey('users', 2), { id: 2 });
  client.setQueryData(oneQueryKey('users', 3), { id: 3 });
  return { client, wrapper };
}

describe('delete hooks drop the deleted record from the cache (#93)', () => {
  test('useDelete removes the one-query of the deleted id', async () => {
    const { client, wrapper } = setup({ deleteOne: jest.fn(async () => ({ id: 1 })) as DataProvider['deleteOne'] });
    const { result } = await renderHook(() => useDelete<{ id: number }>('users'), { wrapper });

    await act(async () => {
      await result.current.mutateAsync(1);
    });

    expect(client.getQueryData(oneQueryKey('users', 1))).toBeUndefined();
    expect(client.getQueryData(oneQueryKey('users', 2))).toEqual({ id: 2 });
  });

  test('useDeleteMany removes the one-query of each deleted id and keeps the failed ones', async () => {
    const deleteMany = jest.fn(async () => ({
      deleted: [
        { id: 1, data: { id: 1 } },
        { id: 2, data: { id: 2 } },
      ],
      failed: [{ id: 3, error: new Error('nope') }],
    }));
    const { client, wrapper } = setup({ deleteMany: deleteMany as DataProvider['deleteMany'] });
    const { result } = await renderHook(() => useDeleteMany<{ id: number }>('users'), { wrapper });

    await act(async () => {
      await result.current.mutateAsync([1, 2, 3]);
    });

    expect(client.getQueryData(oneQueryKey('users', 1))).toBeUndefined();
    expect(client.getQueryData(oneQueryKey('users', 2))).toBeUndefined();
    expect(client.getQueryData(oneQueryKey('users', 3))).toEqual({ id: 3 });
  });
});
