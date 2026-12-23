import type { QueryKey } from './hashKey';

/** `retry` option: a count, a boolean, or a predicate like `shouldRetryQuery`. */
export type RetryValue = boolean | number | ((failureCount: number, error: unknown) => boolean);

/**
 * When an automatic refetch (focus, reconnect) runs for an active query:
 * `true` when its data is stale, `'always'` even when fresh, `false` never.
 * Same values as TanStack Query.
 */
export type RefetchTrigger = boolean | 'always';

/** Query defaults, a subset of TanStack Query's `DefaultOptions['queries']`. */
export interface QueryDefaults {
  staleTime?: number;
  gcTime?: number;
  retry?: RetryValue;
  retryDelay?: number | ((attempt: number) => number);
  /**
   * Refetch active queries when the app returns to the foreground (`AppState`
   * becomes `active`, through `focusManager`). Off unless set. Native name of
   * TanStack Query's `refetchOnWindowFocus`; when unset at a level, that
   * level's `refetchOnWindowFocus` is used.
   */
  refetchOnAppFocus?: RefetchTrigger;
  /** Web name of {@link QueryDefaults.refetchOnAppFocus}, honored as its alias. */
  refetchOnWindowFocus?: RefetchTrigger;
  /**
   * Refetch active queries when the device gets its network back (through
   * `onlineManager`, fed by the optional peer `expo-network`). Off unless set
   * — TanStack Query defaults it to `true`, but here it needs a peer the app
   * may not have installed.
   */
  refetchOnReconnect?: RefetchTrigger;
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
