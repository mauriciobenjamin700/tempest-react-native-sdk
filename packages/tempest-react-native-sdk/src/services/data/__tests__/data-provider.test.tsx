import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import type { ApiClient } from '../../http/types';
import { QueryClient } from '../../query/client/QueryClient';
import { QueryProvider } from '../../query/QueryProvider';
import { type OffsetPage } from '../../query/pagination';

import { createDataProvider, deleteEach, encodeIdSegment, type DataProvider } from '../createDataProvider';
import { TempestDataProvider } from '../TempestDataProvider';
import { useCreate, useDeleteMany, useList, useOne } from '../useResource';

function fakeClient() {
  const calls: { method: string; path: string; options?: unknown }[] = [];
  const record = (method: string) =>
    jest.fn(async (path: string, options?: unknown) => {
      calls.push({ method, path, options });
      return { path } as never;
    });
  const client = {
    get: record('get'),
    post: record('post'),
    put: record('put'),
    patch: record('patch'),
    delete: record('delete'),
  } as unknown as ApiClient;
  return { client, calls };
}

describe('createDataProvider', () => {
  test('maps list params, ids and update method', async () => {
    const { client, calls } = fakeClient();
    const provider = createDataProvider(client, { updateMethod: 'put' });
    await provider.getList('users', { pagination: { page: 2, pageSize: 10 }, sort: { field: 'name', order: 'desc' }, filters: { q: 'ana' } });
    await provider.getOne('users', 'a/b');
    await provider.update('users', 1, { name: 'x' });
    await provider.create('users', { name: 'y' });
    expect(calls).toEqual([
      { method: 'get', path: '/users', options: { params: { q: 'ana', page: 2, size: 10, order_by: 'name', ascending: false } } },
      { method: 'get', path: '/users/a%2Fb', options: undefined },
      { method: 'put', path: '/users/1', options: { body: { name: 'x' } } },
      { method: 'post', path: '/users', options: { body: { name: 'y' } } },
    ]);
  });

  test('refuses dot-segment ids and collects deleteMany failures', async () => {
    expect(() => encodeIdSegment('..')).toThrow(TypeError);
    const provider = { deleteOne: jest.fn(async (_: string, id: string | number) => {
      if (id === 2) throw new Error('nope');
      return id;
    }) } as unknown as Pick<DataProvider, 'deleteOne'>;
    const result = await deleteEach(provider, 'users', [1, 2]);
    expect(result.deleted).toEqual([{ id: 1, data: 1 }]);
    expect(result.failed.map((entry) => entry.id)).toEqual([2]);
  });
});

describe('resource hooks', () => {
  test('useList/useOne read, useCreate invalidates the list, useDeleteMany reports', async () => {
    let total = 1;
    const provider: DataProvider = {
      getList: jest.fn(async () => ({ items: [], total, page: 1, pages: 1 }) as OffsetPage<never>),
      getOne: jest.fn(async (_: string, id: string | number) => ({ id }) as never),
      getMany: jest.fn(),
      create: jest.fn(async () => {
        total += 1;
        return {} as never;
      }),
      update: jest.fn(),
      deleteOne: jest.fn(async () => ({}) as never),
    };
    function Screen() {
      const list = useList('users', { pagination: { page: 1 } });
      const one = useOne<{ id: number }>('users', 7);
      const none = useOne('users', null);
      const create = useCreate('users');
      const remove = useDeleteMany('users');
      return (
        <>
          <Text>{`total:${list.data?.total ?? '-'} one:${one.data?.id ?? '-'} none:${none.fetchStatus}`}</Text>
          <Pressable onPress={() => create.mutate({ name: 'x' })}>
            <Text>create</Text>
          </Pressable>
          <Pressable onPress={() => remove.mutate([1, 2])}>
            <Text>{`deleted:${remove.data?.deleted.length ?? '-'}`}</Text>
          </Pressable>
        </>
      );
    }
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } });
    const screen = await render(
      <QueryProvider client={client}>
        <TempestDataProvider provider={provider}>
          <Screen />
        </TempestDataProvider>
      </QueryProvider>
    );
    await waitFor(() => expect(screen.getByText('total:1 one:7 none:idle')).toBeTruthy());
    await act(async () => fireEvent.press(screen.getByText('create')));
    await waitFor(() => expect(screen.getByText('total:2 one:7 none:idle')).toBeTruthy());
    await act(async () => fireEvent.press(screen.getByText('deleted:-')));
    await waitFor(() => expect(screen.getByText('deleted:2')).toBeTruthy());
    expect(provider.getOne).toHaveBeenCalledTimes(1);
  });
});
