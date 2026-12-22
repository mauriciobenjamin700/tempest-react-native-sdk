import { useState } from 'react';

import { hashKey, type QueryKey } from './client/hashKey';
import { keepPreviousData, useQuery, type UseQueryOptions } from './client/useQuery';
import type { OffsetPage, OffsetParams, PageFetchContext } from './pagination';

/** Options of `usePaginatedQuery`. */
export interface UsePaginatedQueryOptions<T>
  extends Omit<UseQueryOptions<OffsetPage<T>>, 'queryKey' | 'queryFn' | 'select' | 'placeholderData'> {
  queryKey: QueryKey;
  /**
   * Fetches one page. The second argument carries the query's `AbortSignal`,
   * kept out of `params` so `params` can still go to `api.get(path, { params })`.
   */
  queryFn: (params: OffsetParams, context: PageFetchContext) => Promise<OffsetPage<T>> | OffsetPage<T>;
  /** First page when uncontrolled. Default `1`. */
  initialPage?: number;
  /** Controlled page; pair with `onPageChange`. */
  page?: number;
  onPageChange?: (page: number) => void;
  /** Default `20`. */
  pageSize?: number;
  /** Name of the size parameter. Default `"size"`. */
  sizeParam?: 'size' | 'page_size';
  orderBy?: string;
  ascending?: boolean;
}

/** What `usePaginatedQuery` returns. */
export interface UsePaginatedQueryResult<T> {
  page: OffsetPage<T> | undefined;
  items: T[];
  pageNumber: number;
  pageCount: number;
  total: number;
  hasNext: boolean;
  hasPrev: boolean;
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  setPage: (page: number) => void;
  next: () => void;
  prev: () => void;
  refetch: () => void;
}

/**
 * Offset pagination over a `fastapi-pagination` `Page[T]` endpoint. Keeps
 * the previous page on screen while the next one loads; changing `queryKey`
 * goes back to page 1. Controlled (`page` + `onPageChange`) or uncontrolled.
 *
 * @param options - Key, fetcher and paging options.
 * @returns Page data and navigation.
 */
export function usePaginatedQuery<T>(options: UsePaginatedQueryOptions<T>): UsePaginatedQueryResult<T> {
  const {
    queryKey,
    queryFn,
    initialPage = 1,
    page: controlledPage,
    onPageChange,
    pageSize = 20,
    sizeParam = 'size',
    orderBy,
    ascending = false,
    ...queryOptions
  } = options;

  const keyHash = hashKey(queryKey);
  const [paging, setPaging] = useState({ keyHash, page: initialPage });
  if (paging.keyHash !== keyHash) setPaging({ keyHash, page: 1 });
  const ownPage = paging.keyHash === keyHash ? paging.page : 1;
  const controlled = controlledPage !== undefined;
  const pageNumber = controlled ? Math.max(1, controlledPage) : ownPage;

  const query = useQuery<OffsetPage<T>>({
    ...queryOptions,
    queryKey: [...queryKey, { page: pageNumber, pageSize, sizeParam, orderBy, ascending }],
    queryFn: ({ signal }) => {
      const params: OffsetParams = { page: pageNumber, [sizeParam]: pageSize };
      if (orderBy) {
        params.order_by = orderBy;
        params.ascending = ascending;
      }
      return queryFn(params, { signal });
    },
    placeholderData: keepPreviousData,
  });

  const page = query.data;
  const pageCount = page?.pages ?? 0;
  const goTo = (next: number): void => {
    const target = Math.max(1, next);
    if (controlled) onPageChange?.(target);
    else setPaging((current) => ({ ...current, page: target }));
  };

  return {
    page,
    items: page?.items ?? [],
    pageNumber,
    pageCount,
    total: page?.total ?? 0,
    hasNext: pageNumber < pageCount,
    hasPrev: pageNumber > 1,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    setPage: goTo,
    next: () => {
      if (pageNumber < pageCount) goTo(pageNumber + 1);
    },
    prev: () => {
      if (pageNumber > 1) goTo(pageNumber - 1);
    },
    refetch: () => void query.refetch().catch(() => undefined),
  };
}
