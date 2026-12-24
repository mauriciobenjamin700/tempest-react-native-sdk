import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Pressable, Text } from 'react-native';

import { QueryClient } from '../client/QueryClient';
import { useMutation } from '../client/useMutation';
import { useQuery } from '../client/useQuery';
import type { CursorPage, OffsetPage } from '../pagination';
import { QueryProvider } from '../QueryProvider';
import { useCursorQuery } from '../useCursorQuery';
import { usePaginatedQuery } from '../usePaginatedQuery';

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } });
const wrap = (client: QueryClient) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryProvider client={client}>{children}</QueryProvider>;
  };

function Todos({ fetcher }: { fetcher: () => Promise<string[]> }) {
  const query = useQuery({ queryKey: ['todos'], queryFn: fetcher, select: (items: string[]) => items.join(',') });
  const add = useMutation({
    mutationFn: async (title: string) => title,
    onSuccess: () => undefined,
  });
  if (query.isLoading) return <Text>loading</Text>;
  return (
    <>
      <Text>todos:{query.data}</Text>
      <Pressable onPress={() => add.mutate('x')}>
        <Text>add</Text>
      </Pressable>
      <Text>mutation:{add.status}</Text>
    </>
  );
}

describe('query hooks', () => {
  test('useQuery loads, selects and refetches after invalidation', async () => {
    const client = newClient();
    const fetcher = jest.fn().mockResolvedValueOnce(['a']).mockResolvedValueOnce(['a', 'b']);
    const Wrapper = wrap(client);
    const screen = await render(<Todos fetcher={fetcher} />, { wrapper: Wrapper });
    await waitFor(() => expect(screen.getByText('todos:a')).toBeTruthy());
    await act(async () => client.invalidateQueries({ queryKey: ['todos'] }));
    expect(screen.getByText('todos:a,b')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText('add')));
    await waitFor(() => expect(screen.getByText('mutation:success')).toBeTruthy());
  });

  test('usePaginatedQuery sends page params and navigates', async () => {
    const queryFn = jest.fn(async (params: { page?: number }): Promise<OffsetPage<string>> => ({
      items: [`row-${params.page}`],
      total: 2,
      page: params.page ?? 1,
      pages: 2,
    }));
    function Pages() {
      const pager = usePaginatedQuery({ queryKey: ['rows'], queryFn, pageSize: 1 });
      return (
        <Pressable onPress={pager.next}>
          <Text>{`${pager.items.join()}|${pager.pageNumber}/${pager.pageCount}|${pager.hasNext}`}</Text>
        </Pressable>
      );
    }
    const screen = await render(<Pages />, { wrapper: wrap(newClient()) });
    await waitFor(() => expect(screen.getByText('row-1|1/2|true')).toBeTruthy());
    expect(queryFn).toHaveBeenCalledWith({ page: 1, size: 1 }, { signal: expect.any(AbortSignal) });
    await act(async () => fireEvent.press(screen.getByText('row-1|1/2|true')));
    await waitFor(() => expect(screen.getByText('row-2|2/2|false')).toBeTruthy());
  });

  test('useCursorQuery appends the next batch', async () => {
    const queryFn = jest.fn(async ({ cursor }: { cursor?: string | null }): Promise<CursorPage<string>> =>
      cursor ? { items: ['c'], next_cursor: null, has_more: false, limit: 2 } : { items: ['a', 'b'], next_cursor: 'n1', has_more: true, limit: 2 }
    );
    function Feed() {
      const feed = useCursorQuery({ queryKey: ['feed'], queryFn, limit: 2 });
      return (
        <Pressable onPress={feed.fetchNextPage}>
          <Text>{`${feed.items.join()}|${feed.hasNextPage}`}</Text>
        </Pressable>
      );
    }
    const screen = await render(<Feed />, { wrapper: wrap(newClient()) });
    await waitFor(() => expect(screen.getByText('a,b|true')).toBeTruthy());
    await act(async () => fireEvent.press(screen.getByText('a,b|true')));
    await waitFor(() => expect(screen.getByText('a,b,c|false')).toBeTruthy());
    expect(queryFn).toHaveBeenLastCalledWith(
      { cursor: 'n1', limit: 2, order_by: undefined, ascending: false },
      { signal: expect.any(AbortSignal) },
    );
  });
});
