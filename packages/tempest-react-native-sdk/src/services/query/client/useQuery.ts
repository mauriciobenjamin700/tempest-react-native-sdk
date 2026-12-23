import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import { useQueryClient } from './context';
import { hashKey, type QueryKey } from './hashKey';
import type { QueryDefaults, QueryFunction, QueryState } from './types';

/**
 * `placeholderData` helper that keeps showing the previous key's data while
 * the new key loads (pagination). Same name and role as TanStack Query's.
 *
 * @param previous - Data of the previous key.
 * @returns The same data.
 */
export function keepPreviousData<T>(previous: T | undefined): T | undefined {
  return previous;
}

/** Options of `useQuery`, a subset of TanStack Query's `UseQueryOptions`. */
export interface UseQueryOptions<TData, TSelected = TData> extends QueryDefaults {
  queryKey: QueryKey;
  queryFn: QueryFunction<TData>;
  enabled?: boolean;
  select?: (data: TData) => TSelected;
  initialData?: TData;
  placeholderData?: TData | ((previous: TData | undefined) => TData | undefined);
  /** Poll every N ms while mounted (`false` disables). */
  refetchInterval?: number | false;
}

/** What `useQuery` returns. */
export interface UseQueryResult<TSelected> {
  data: TSelected | undefined;
  error: Error | null;
  status: QueryState['status'];
  fetchStatus: QueryState['fetchStatus'];
  isPending: boolean;
  isLoading: boolean;
  isFetching: boolean;
  isSuccess: boolean;
  isError: boolean;
  isPlaceholderData: boolean;
  dataUpdatedAt: number;
  refetch: () => Promise<unknown>;
}

/**
 * Reads a key from the `QueryClient`, fetching it when missing or stale, and
 * re-rendering on every cache change. TanStack Query contract for the options
 * listed in `UseQueryOptions`. `refetchOnAppFocus` (alias
 * `refetchOnWindowFocus`) and `refetchOnReconnect` refetch it while mounted
 * and enabled, once its `QueryClient` is mounted (`QueryProvider` does it).
 *
 * @param options - Key, function and options.
 * @returns The query state.
 */
export function useQuery<TData, TSelected = TData>(
  options: UseQueryOptions<TData, TSelected>
): UseQueryResult<TSelected> {
  const client = useQueryClient();
  const hash = hashKey(options.queryKey);
  const key = useMemo(() => JSON.parse(hash) as QueryKey, [hash]);
  const enabled = options.enabled ?? true;
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  useState(() => {
    if (options.initialData !== undefined && client.getQueryData(key) === undefined) {
      client.setQueryData(key, options.initialData);
    }
    return null;
  });

  const subscribe = useCallback((listener: () => void) => client.subscribe(key, listener, enabled), [client, key, enabled]);
  const read = useCallback(() => client.getQueryState<TData>(key), [client, key]);
  const state = useSyncExternalStore(subscribe, read, read);

  const fetchNow = useCallback(() => {
    const { queryFn: _fn, ...rest } = optionsRef.current;
    return client.fetchQuery({ ...rest, queryKey: key, queryFn: (context) => optionsRef.current.queryFn(context) });
  }, [client, key]);

  useEffect(() => {
    if (enabled) fetchNow().catch(() => undefined);
  }, [enabled, fetchNow]);

  const interval = options.refetchInterval;
  useEffect(() => {
    if (!enabled || !interval) return;
    const timer = setInterval(() => {
      client.refetch(key).catch(() => undefined);
    }, interval);
    return () => clearInterval(timer);
  }, [client, key, enabled, interval]);

  const [previous, setPrevious] = useState<TData | undefined>(undefined);
  if (state.data !== undefined && state.data !== previous) setPrevious(state.data);

  const placeholder =
    state.data === undefined && options.placeholderData !== undefined
      ? typeof options.placeholderData === 'function'
        ? (options.placeholderData as (prev: TData | undefined) => TData | undefined)(previous)
        : options.placeholderData
      : undefined;
  const raw = state.data ?? placeholder;
  const data = raw === undefined ? undefined : options.select ? options.select(raw) : (raw as unknown as TSelected);
  const isPlaceholderData = state.data === undefined && placeholder !== undefined;
  const status = isPlaceholderData ? 'success' : state.status;

  return {
    data,
    error: state.error,
    status,
    fetchStatus: state.fetchStatus,
    isPending: status === 'pending',
    isLoading: status === 'pending' && state.fetchStatus === 'fetching',
    isFetching: state.fetchStatus === 'fetching',
    isSuccess: status === 'success',
    isError: status === 'error',
    isPlaceholderData,
    dataUpdatedAt: state.dataUpdatedAt,
    refetch: () => client.refetch(key),
  };
}
