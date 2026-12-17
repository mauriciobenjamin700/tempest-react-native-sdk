import type { QueryKey } from './hashKey';

/** `retry` option: a count, a boolean, or a predicate like `shouldRetryQuery`. */
export type RetryValue = boolean | number | ((failureCount: number, error: unknown) => boolean);

/** Query defaults, a subset of TanStack Query's `DefaultOptions['queries']`. */
export interface QueryDefaults {
  staleTime?: number;
  gcTime?: number;
  retry?: RetryValue;
  retryDelay?: number | ((attempt: number) => number);
  /** Accepted for API parity; the native client has no window-focus refetch. */
  refetchOnWindowFocus?: boolean;
}

/** Mutation defaults. */
export interface MutationDefaults {
  retry?: RetryValue;
  retryDelay?: number | ((attempt: number) => number);
}

/** `createQueryClient` / `QueryClient` defaults. */
export interface DefaultOptions {
  queries?: QueryDefaults;
  mutations?: MutationDefaults;
}

/** Context handed to a `queryFn`. */
export interface QueryFunctionContext {
  queryKey: QueryKey;
  signal: AbortSignal;
}

/** Fetches the data of one key. */
export type QueryFunction<TData> = (context: QueryFunctionContext) => Promise<TData> | TData;

/** Cached state of one key. */
export interface QueryState<TData = unknown> {
  data: TData | undefined;
  error: Error | null;
  status: 'pending' | 'success' | 'error';
  fetchStatus: 'idle' | 'fetching';
  dataUpdatedAt: number;
  isInvalidated: boolean;
}

/** Options of `fetchQuery` / `prefetchQuery`. */
export interface FetchQueryOptions<TData> extends QueryDefaults {
  queryKey: QueryKey;
  queryFn: QueryFunction<TData>;
}

/** Filter accepted by `invalidateQueries`, `cancelQueries`, `removeQueries`. */
export interface QueryFilters {
  queryKey?: QueryKey;
  exact?: boolean;
}
