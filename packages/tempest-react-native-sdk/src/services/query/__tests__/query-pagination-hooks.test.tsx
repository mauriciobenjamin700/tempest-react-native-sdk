import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Pressable, Text } from 'react-native';

import { QueryClient } from '../client/QueryClient';
import type { CursorPage, CursorParams, OffsetPage, OffsetParams } from '../pagination';
import { QueryProvider } from '../QueryProvider';
import { useCursorQuery } from '../useCursorQuery';
import { usePaginatedQuery } from '../usePaginatedQuery';

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } });
const wrap = (client: QueryClient) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryProvider client={client}>{children}</QueryProvider>;
  };

describe('pagination hooks (#93)', () => {
  test('useCursorQuery drops a next batch that lands after the first page was refetched', async () => {
    const client = newClient();
    let releaseNext!: (page: CursorPage<string>) => void;
    let firstCalls = 0;
    const queryFn = jest.fn((params: CursorParams): Promise<CursorPage<string>> => {
      if (params.cursor) {
        return new Promise((resolve) => {
          releaseNext = resolve;
        });
      }
      firstCalls += 1;
      return Promise.resolve(
        firstCalls === 1
          ? { items: ['a', 'b'], next_cursor: 'n1', has_more: true, limit: 2 }
          : { items: ['z', 'a'], next_cursor: 'n2', has_more: true, limit: 2 },
      );
    });
    function Feed() {
      const feed = useCursorQuery({ queryKey: ['feed'], queryFn, limit: 2 });
      return (
        <Pressable onPress={feed.fetchNextPage}>
          <Text>{`items:${feed.items.join()}`}</Text>
        </Pressable>
      );
    }
    const screen = await render(<Feed />, { wrapper: wrap(client) });
    await waitFor(() => expect(screen.getByText('items:a,b')).toBeTruthy());
    await act(async () => fireEvent.press(screen.getByText('items:a,b')));
    await act(async () => client.invalidateQueries({ queryKey: ['feed'] }));
    expect(screen.getByText('items:z,a')).toBeTruthy();
    await act(async () => releaseNext({ items: ['c', 'd'], next_cursor: null, has_more: false, limit: 2 }));
    expect(screen.getByText('items:z,a')).toBeTruthy();
  });

  test('useCursorQuery hands an AbortSignal to queryFn and aborts the next batch on unmount', async () => {
    const signals: AbortSignal[] = [];
    const queryFn = jest.fn(
      (_params: CursorParams, context?: { signal: AbortSignal }): Promise<CursorPage<string>> => {
        if (context) signals.push(context.signal);
        if (_params.cursor) return new Promise(() => undefined);
        return Promise.resolve({ items: ['a'], next_cursor: 'n1', has_more: true, limit: 1 });
      },
    );
    function Feed() {
      const feed = useCursorQuery({ queryKey: ['feed-signal'], queryFn, limit: 1 });
      return (
        <Pressable onPress={feed.fetchNextPage}>
          <Text>{`items:${feed.items.join()}`}</Text>
        </Pressable>
      );
    }
    const screen = await render(<Feed />, { wrapper: wrap(newClient()) });
    await waitFor(() => expect(screen.getByText('items:a')).toBeTruthy());
    await act(async () => fireEvent.press(screen.getByText('items:a')));
    expect(signals).toHaveLength(2);
    expect(signals.every((signal) => signal instanceof AbortSignal)).toBe(true);
    await screen.unmount();
    expect(signals[1]?.aborted).toBe(true);
  });

  test('usePaginatedQuery hands the query AbortSignal to queryFn', async () => {
    const signals: AbortSignal[] = [];
    const queryFn = jest.fn(
      async (params: OffsetParams, context?: { signal: AbortSignal }): Promise<OffsetPage<string>> => {
        if (context) signals.push(context.signal);
        return { items: [`row-${params.page}`], total: 1, page: 1, pages: 1 };
      },
    );
    function Pages() {
      const pager = usePaginatedQuery({ queryKey: ['rows-signal'], queryFn, pageSize: 1 });
      return <Text>{`items:${pager.items.join()}`}</Text>;
    }
    const screen = await render(<Pages />, { wrapper: wrap(newClient()) });
    await waitFor(() => expect(screen.getByText('items:row-1')).toBeTruthy());
    expect(signals).toHaveLength(1);
    expect(signals[0]).toBeInstanceOf(AbortSignal);
  });
});
