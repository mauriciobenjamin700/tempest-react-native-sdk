import { useState } from 'react';

import { useQueryClient } from './client/context';
import type { QueryKey } from './client/hashKey';
import { useQuery, type UseQueryOptions } from './client/useQuery';
import type { CursorPage, CursorParams } from './pagination';

/** Options of `useCursorQuery`. */
export interface UseCursorQueryOptions<T>
  extends Omit<UseQueryOptions<CursorPage<T>[]>, 'queryKey' | 'queryFn' | 'select' | 'placeholderData' | 'initialData'> {
  queryKey: QueryKey;
  queryFn: (params: CursorParams) => Promise<CursorPage<T>> | CursorPage<T>;
  /** Default `20`. */
  limit?: number;
  orderBy?: string;
  ascending?: boolean;
}

/** What `useCursorQuery` returns. */
export interface UseCursorQueryResult<T> {
  items: T[];
  pages: CursorPage<T>[];
  hasNextPage: boolean;
  isLoading: boolean;
  isFetchingNextPage: boolean;
  error: Error | null;
  fetchNextPage: () => void;
  refetch: () => void;
}

/**
 * Infinite list over a `CursorPaginationSchema[T]` endpoint: loads the first
 * batch, then `fetchNextPage` appends the next one while `has_more` holds.
 * The pages live in the query cache under the key, so `invalidateQueries`
 * reloads from the first page.
 *
 * @param options - Key, fetcher and batch options.
 * @returns Flattened items, pages and `fetchNextPage`.
 */
export function useCursorQuery<T>(options: UseCursorQueryOptions<T>): UseCursorQueryResult<T> {
  const { queryKey, queryFn, limit = 20, orderBy, ascending = false, ...queryOptions } = options;
  const client = useQueryClient();
  const key = [...queryKey, { limit, orderBy, ascending, cursor: true }];
  const [fetchingNext, setFetchingNext] = useState(false);
  const [nextError, setNextError] = useState<Error | null>(null);

  const query = useQuery<CursorPage<T>[]>({
    ...queryOptions,
    queryKey: key,
    queryFn: async () => [await queryFn({ cursor: null, limit, order_by: orderBy, ascending })],
  });

  const pages = query.data ?? [];
  const last = pages[pages.length - 1];
  const hasNextPage = Boolean(last?.has_more && last.next_cursor);

  const fetchNextPage = (): void => {
    if (!hasNextPage || fetchingNext || !last) return;
    setFetchingNext(true);
    setNextError(null);
    Promise.resolve(queryFn({ cursor: last.next_cursor, limit, order_by: orderBy, ascending }))
      .then((page) => {
        client.setQueryData<CursorPage<T>[]>(key, (current = []) => [...current, page]);
      })
      .catch((error: unknown) => setNextError(error instanceof Error ? error : new Error(String(error))))
      .finally(() => setFetchingNext(false));
  };

  return {
    items: pages.flatMap((page) => page.items),
    pages,
    hasNextPage,
    isLoading: query.isLoading,
    isFetchingNextPage: fetchingNext,
    error: query.error ?? nextError,
    fetchNextPage,
    refetch: () => void query.refetch().catch(() => undefined),
  };
}
