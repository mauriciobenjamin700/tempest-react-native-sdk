import { useEffect, useRef, useState } from 'react';

import { useQueryClient } from './client/context';
import type { QueryKey } from './client/hashKey';
import { useQuery, type UseQueryOptions } from './client/useQuery';
import type { CursorPage, CursorParams, PageFetchContext } from './pagination';

/** Options of `useCursorQuery`. */
export interface UseCursorQueryOptions<T>
  extends Omit<UseQueryOptions<CursorPage<T>[]>, 'queryKey' | 'queryFn' | 'select' | 'placeholderData' | 'initialData'> {
  queryKey: QueryKey;
  /**
   * Fetches one batch. The second argument carries an `AbortSignal`: the
   * query's own for the first batch, and one that aborts on unmount for the
   * batches of `fetchNextPage`. Kept out of `params` so `params` can still go
   * to `api.get(path, { params })` as is.
   */
  queryFn: (params: CursorParams, context: PageFetchContext) => Promise<CursorPage<T>> | CursorPage<T>;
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
 * reloads from the first page. A batch that lands after the cached pages were
 * replaced (a refetch, `invalidateQueries`, `setQueryData`) is dropped rather
 * than appended to pages it does not follow (#93).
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

  const nextController = useRef<AbortController | null>(null);
  useEffect(() => () => nextController.current?.abort(), []);

  const query = useQuery<CursorPage<T>[]>({
    ...queryOptions,
    queryKey: key,
    queryFn: async ({ signal }) => [await queryFn({ cursor: null, limit, order_by: orderBy, ascending }, { signal })],
  });

  const pages = query.data ?? [];
  const last = pages[pages.length - 1];
  const hasNextPage = Boolean(last?.has_more && last.next_cursor);

  const fetchNextPage = (): void => {
    if (!hasNextPage || fetchingNext || !last) return;
    const base = query.data;
    const controller = new AbortController();
    nextController.current = controller;
    setFetchingNext(true);
    setNextError(null);
    Promise.resolve(queryFn({ cursor: last.next_cursor, limit, order_by: orderBy, ascending }, { signal: controller.signal }))
      .then((page) => {
        if (controller.signal.aborted || client.getQueryData(key) !== base) return;
        client.setQueryData<CursorPage<T>[]>(key, (current = []) => [...current, page]);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setNextError(error instanceof Error ? error : new Error(String(error)));
      })
      .finally(() => {
        if (nextController.current === controller) nextController.current = null;
        if (!controller.signal.aborted) setFetchingNext(false);
      });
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
