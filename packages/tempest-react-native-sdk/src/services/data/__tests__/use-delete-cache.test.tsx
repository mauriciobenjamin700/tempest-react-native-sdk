import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { QueryClient } from '../../query/client/QueryClient';
import { QueryProvider } from '../../query/QueryProvider';
import type { DataProvider } from '../createDataProvider';
import { TempestDataProvider } from '../TempestDataProvider';
import { oneQueryKey, useDelete, useDeleteMany, useOne } from '../useResource';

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

describe('a mounted useOne settles after its record is deleted (#93)', () => {
  function mountDetail(provider: Partial<DataProvider>) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryProvider client={client}>
        <TempestDataProvider provider={provider as DataProvider}>{children}</TempestDataProvider>
      </QueryProvider>
    );
    return { client, wrapper };
  }

  test('useDelete refetches the observed one-query and surfaces the backend error', async () => {
    const gone = new Error('404');
    let deleted = false;
    const getOne = jest.fn(async () => {
      if (deleted) throw gone;
      return { id: 1 };
    });
    const deleteOne = jest.fn(async () => {
      deleted = true;
      return { id: 1 };
    });
    const { client, wrapper } = mountDetail({ getOne: getOne as DataProvider['getOne'], deleteOne: deleteOne as DataProvider['deleteOne'] });
    const { result } = await renderHook(
      () => ({ one: useOne<{ id: number }>('users', 1), remove: useDelete<{ id: number }>('users') }),
      { wrapper }
    );
    await waitFor(() => expect(result.current.one.isSuccess).toBe(true));

    await act(async () => {
      await result.current.remove.mutateAsync(1);
    });

    await waitFor(() => expect(result.current.one.status).toBe('error'));
    expect(result.current.one.error).toBe(gone);
    expect(result.current.one.data).toBeUndefined();
    expect(result.current.one.isFetching).toBe(false);
    expect(getOne).toHaveBeenCalledTimes(2);
    expect(client.getQueryState(oneQueryKey('users', 1)).status).toBe('error');
  });

  test('useDeleteMany refetches only the observed one-queries of deleted ids', async () => {
    const getOne = jest.fn(async (_resource: string, id: string | number) => {
      if (id === 1) throw new Error('404');
      return { id };
    });
    const deleteMany = jest.fn(async () => ({ deleted: [{ id: 1, data: { id: 1 } }, { id: 2, data: { id: 2 } }], failed: [] }));
    const { client, wrapper } = mountDetail({ getOne: getOne as DataProvider['getOne'], deleteMany: deleteMany as DataProvider['deleteMany'] });
    client.setQueryData(oneQueryKey('users', 1), { id: 1 });
    client.setQueryData(oneQueryKey('users', 2), { id: 2 });
    const { result } = await renderHook(
      () => ({ one: useOne<{ id: number }>('users', 1, { staleTime: Infinity }), remove: useDeleteMany<{ id: number }>('users') }),
      { wrapper }
    );

    await act(async () => {
      await result.current.remove.mutateAsync([1, 2]);
    });

    await waitFor(() => expect(result.current.one.status).toBe('error'));
    expect(result.current.one.data).toBeUndefined();
    expect(getOne).toHaveBeenCalledTimes(1);
    expect(getOne).toHaveBeenCalledWith('users', 1);
    expect(client.getQueryData(oneQueryKey('users', 2))).toBeUndefined();
  });

  test('a disabled useOne is left empty and not refetched', async () => {
    const getOne = jest.fn(async () => ({ id: 1 }));
    const deleteOne = jest.fn(async () => ({ id: 1 }));
    const { client, wrapper } = mountDetail({ getOne: getOne as DataProvider['getOne'], deleteOne: deleteOne as DataProvider['deleteOne'] });
    client.setQueryData(oneQueryKey('users', 1), { id: 1 });
    const { result } = await renderHook(
      () => ({ one: useOne<{ id: number }>('users', 1, { enabled: false }), remove: useDelete<{ id: number }>('users') }),
      { wrapper }
    );

    await act(async () => {
      await result.current.remove.mutateAsync(1);
    });

    expect(result.current.one.data).toBeUndefined();
    expect(getOne).not.toHaveBeenCalled();
  });
});
