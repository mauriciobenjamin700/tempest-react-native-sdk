import { hashKey, matchesKey, type QueryKey } from './hashKey';
import { focusManager, onlineManager } from './managers';
import type {
  DefaultOptions,
  FetchQueryOptions,
  QueryDefaults,
  QueryFilters,
  QueryFunction,
  QueryState,
  RefetchTrigger,
  RetryValue,
} from './types';

interface QueryEntry {
  key: QueryKey;
  state: QueryState;
  listeners: Map<() => void, boolean>;
  promise?: Promise<unknown>;
  controller?: AbortController;
  queryFn?: QueryFunction<unknown>;
  options: FetchQueryOptions<unknown> | undefined;
  gcTimer?: ReturnType<typeof setTimeout>;
}

const EMPTY_STATE: QueryState = {
  data: undefined,
  error: null,
  status: 'pending',
  fetchStatus: 'idle',
  dataUpdatedAt: 0,
  isInvalidated: false,
};

/**
 * Whether another attempt should run after `failureCount` failures.
 *
 * @param retry - The `retry` option.
 * @param failureCount - Failures so far.
 * @param error - The last error.
 * @returns Whether to retry.
 */
export function shouldRetry(retry: RetryValue | undefined, failureCount: number, error: unknown): boolean {
  if (typeof retry === 'function') return retry(failureCount, error);
  if (typeof retry === 'number') return failureCount <= retry;
  return retry === true;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const onAbort = (): void => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Runs `fn` with the retry policy. The wait between attempts ends as soon as
 * `signal` aborts and no further attempt is made (the last error is thrown),
 * so a `queryFn` that ignores its signal never fires after `cancelQueries`,
 * `removeQueries` or `clear()`.
 *
 * @param fn - The attempt.
 * @param retry - Retry option.
 * @param retryDelay - Delay option (default exponential, capped at 30s).
 * @param signal - Abort signal that stops retrying.
 * @returns The first successful result.
 */
export async function runWithRetry<T>(
  fn: () => Promise<T> | T,
  retry: RetryValue | undefined,
  retryDelay: number | ((attempt: number) => number) | undefined,
  signal?: AbortSignal
): Promise<T> {
  let failures = 0;
  for (;;) {
    try {
      return await fn();
    } catch (error) {
      failures += 1;
      if (signal?.aborted || !shouldRetry(retry, failures, error)) throw error;
      const delay =
        typeof retryDelay === 'function' ? retryDelay(failures) : (retryDelay ?? Math.min(1000 * 2 ** (failures - 1), 30_000));
      await sleep(delay, signal);
      if (signal?.aborted) throw error;
    }
  }
}

/** The automatic refetches a `QueryClient` reacts to. */
type RefetchEvent = 'focus' | 'reconnect';

/**
 * The trigger one level of options (a query's, or the client defaults) sets
 * for an event, `undefined` when that level is silent about it.
 *
 * @param options - One level of options.
 * @param event - The event.
 * @returns The trigger at that level.
 */
function triggerAt(options: QueryDefaults | undefined, event: RefetchEvent): RefetchTrigger | undefined {
  if (!options) return undefined;
  if (event === 'reconnect') return options.refetchOnReconnect;
  return options.refetchOnAppFocus ?? options.refetchOnWindowFocus;
}

/**
 * In-memory query cache with the TanStack Query `QueryClient` surface the SDK
 * uses (`getQueryData`, `setQueryData`, `fetchQuery`, `invalidateQueries`,
 * `cancelQueries`, `removeQueries`, `clear`). Implemented in the SDK because
 * `@tanstack/react-query` is not a dependency of the native package.
 */
export class QueryClient {
  private readonly cache = new Map<string, QueryEntry>();
  /**
   * The fetch that replaced an aborted one, keyed by the aborted fetch's
   * controller. Recorded when the abort happens, so the aborted fetch's
   * callers still get the replacement after it has settled and left
   * `entry.promise`.
   */
  private readonly replacements = new WeakMap<AbortController, Promise<unknown>>();
  readonly defaultOptions: DefaultOptions;
  private mountCount = 0;
  private unsubscribeFocus: (() => void) | undefined;
  private unsubscribeOnline: (() => void) | undefined;

  /**
   * @param config - `{ defaultOptions }`, as in TanStack Query.
   */
  constructor(config: { defaultOptions?: DefaultOptions } = {}) {
    this.defaultOptions = config.defaultOptions ?? {};
  }

  /**
   * Starts listening to `focusManager` (and, once some query asks for
   * `refetchOnReconnect`, `onlineManager`). `QueryProvider` and
   * `QueryClientProvider` call it on mount; call it yourself only for a
   * client used outside them. Counted, like TanStack Query's: each `mount()`
   * needs its `unmount()`.
   */
  mount(): void {
    this.mountCount += 1;
    if (this.mountCount !== 1) return;
    this.unsubscribeFocus = focusManager.subscribe((focused) => {
      if (focused) this.refetchOn('focus');
    });
    if (triggerAt(this.defaultOptions.queries, 'reconnect')) this.listenOnline();
  }

  /** Stops the listeners of {@link QueryClient.mount} after the last `unmount()`. */
  unmount(): void {
    if (this.mountCount === 0) return;
    this.mountCount -= 1;
    if (this.mountCount !== 0) return;
    this.unsubscribeFocus?.();
    this.unsubscribeOnline?.();
    this.unsubscribeFocus = undefined;
    this.unsubscribeOnline = undefined;
  }

  /**
   * Subscribes to `onlineManager` while mounted. Deferred until a query
   * asks for it, because the default source loads `expo-network`, an
   * optional peer, and warns when it is missing.
   */
  private listenOnline(): void {
    if (this.mountCount === 0 || this.unsubscribeOnline) return;
    this.unsubscribeOnline = onlineManager.subscribe((online) => {
      if (online) this.refetchOn('reconnect');
    });
  }

  /**
   * Refetches the active queries whose trigger for `event` fires: stale ones
   * for `true`, all of them for `'always'`. A focus while offline refetches
   * nothing. A fetch already in flight is joined, not restarted.
   *
   * @param event - What happened.
   */
  private refetchOn(event: RefetchEvent): void {
    if (event === 'focus' && !onlineManager.isOnline()) return;
    const defaults = this.defaultOptions.queries;
    for (const entry of this.cache.values()) {
      if (!entry.queryFn || !this.hasEnabledObserver(entry)) continue;
      const trigger = triggerAt(entry.options, event) ?? triggerAt(defaults, event) ?? false;
      if (trigger === false) continue;
      const staleTime = entry.options?.staleTime ?? defaults?.staleTime ?? 0;
      if (trigger === 'always' || this.isStale(entry.key, staleTime)) {
        this.run(entry).catch(() => undefined);
      }
    }
  }

  private entry(key: QueryKey): QueryEntry {
    const hash = hashKey(key);
    let found = this.cache.get(hash);
    if (!found) {
      found = { key, state: EMPTY_STATE, listeners: new Map(), options: undefined };
      this.cache.set(hash, found);
    }
    return found;
  }

  private write(entry: QueryEntry, patch: Partial<QueryState>): void {
    entry.state = { ...entry.state, ...patch };
    entry.listeners.forEach((_enabled, listener) => listener());
  }

  private isCached(entry: QueryEntry): boolean {
    return this.cache.get(hashKey(entry.key)) === entry;
  }

  private hasEnabledObserver(entry: QueryEntry): boolean {
    return [...entry.listeners.values()].some(Boolean);
  }

  private scheduleGc(entry: QueryEntry): void {
    clearTimeout(entry.gcTimer);
    if (entry.listeners.size > 0 || !this.isCached(entry)) return;
    const gcTime = entry.options?.gcTime ?? this.defaultOptions.queries?.gcTime ?? 5 * 60 * 1000;
    if (!Number.isFinite(gcTime)) return;
    entry.gcTimer = setTimeout(() => {
      if (entry.listeners.size === 0 && this.isCached(entry)) this.cache.delete(hashKey(entry.key));
    }, gcTime);
    (entry.gcTimer as { unref?: () => void }).unref?.();
  }

  /**
   * Subscribes to one key; used by `useQuery`. Keeps the entry alive while
   * subscribed and schedules garbage collection after the last listener.
   * Only enabled observers make `invalidateQueries`/`removeQueries` refetch
   * the key, as TanStack Query skips disabled observers.
   *
   * @param key - The query key.
   * @param listener - Called on every state change.
   * @param enabled - Whether this observer wants automatic refetches.
   * @returns Unsubscribe.
   */
  subscribe(key: QueryKey, listener: () => void, enabled = true): () => void {
    const entry = this.entry(key);
    clearTimeout(entry.gcTimer);
    entry.listeners.set(listener, enabled);
    return () => {
      entry.listeners.delete(listener);
      this.scheduleGc(entry);
    };
  }

  /**
   * @param key - The query key.
   * @returns The cached state (a stable empty state when absent).
   */
  getQueryState<TData = unknown>(key: QueryKey): QueryState<TData> {
    return (this.cache.get(hashKey(key))?.state ?? EMPTY_STATE) as QueryState<TData>;
  }

  /**
   * @param key - The query key.
   * @returns The cached data, if any.
   */
  getQueryData<TData = unknown>(key: QueryKey): TData | undefined {
    return this.getQueryState<TData>(key).data;
  }

  /**
   * Writes data for a key (optimistic updates, mutation results).
   *
   * @param key - The query key.
   * @param updater - The new data, or a function of the current data.
   * @returns The written data.
   */
  setQueryData<TData = unknown>(key: QueryKey, updater: TData | undefined | ((current: TData | undefined) => TData | undefined)): TData | undefined {
    const entry = this.entry(key);
    const data =
      typeof updater === 'function'
        ? (updater as (current: TData | undefined) => TData | undefined)(entry.state.data as TData | undefined)
        : updater;
    this.write(entry, { data, status: data === undefined ? entry.state.status : 'success', error: null, dataUpdatedAt: Date.now(), isInvalidated: false });
    this.scheduleGc(entry);
    return data;
  }

  /**
   * Whether the cached data of a key is older than `staleTime` or invalidated.
   *
   * @param key - The query key.
   * @param staleTime - Freshness window in ms.
   * @returns Whether it is stale.
   */
  isStale(key: QueryKey, staleTime = this.defaultOptions.queries?.staleTime ?? 0): boolean {
    const state = this.getQueryState(key);
    if (state.status !== 'success' || state.isInvalidated) return true;
    return Date.now() - state.dataUpdatedAt >= staleTime;
  }

  /**
   * Fetches a key, deduplicating concurrent calls; serves fresh cached data
   * without calling `queryFn`.
   *
   * @param options - Key, function and per-query options.
   * @returns The data.
   */
  async fetchQuery<TData>(options: FetchQueryOptions<TData>): Promise<TData> {
    const entry = this.entry(options.queryKey);
    entry.queryFn = options.queryFn as QueryFunction<unknown>;
    entry.options = options as FetchQueryOptions<unknown>;
    if (triggerAt(options, 'reconnect')) this.listenOnline();
    if (!this.isStale(options.queryKey, options.staleTime ?? this.defaultOptions.queries?.staleTime ?? 0)) {
      return entry.state.data as TData;
    }
    return this.run(entry) as Promise<TData>;
  }

  /**
   * Runs the stored `queryFn` of an entry, joining the fetch already in flight.
   *
   * With `cancelRefetch`, an in-flight fetch is aborted and a new one starts
   * instead of being joined: it may have been sent before the change that made
   * the key stale, and joining it would install that old answer as fresh. The
   * aborted fetch never writes to the cache, and its callers (`fetchQuery`,
   * `useQuery`) are handed the result of the fetch that replaced it rather
   * than an `AbortError` — even when the replacement settled first, since it
   * is recorded at abort time.
   *
   * @param entry - The cache entry.
   * @param cancelRefetch - Abort and restart an in-flight fetch.
   * @returns The data.
   */
  private run(entry: QueryEntry, cancelRefetch = false): Promise<unknown> {
    if (entry.promise && !cancelRefetch) return entry.promise;
    const queryFn = entry.queryFn;
    if (!queryFn) return entry.promise ?? Promise.resolve(entry.state.data);
    const previous = entry.controller;
    previous?.abort();
    const controller = new AbortController();
    entry.controller = controller;
    const defaults = this.defaultOptions.queries ?? {};
    const retry = entry.options?.retry ?? defaults.retry ?? 3;
    const retryDelay = entry.options?.retryDelay ?? defaults.retryDelay;
    this.write(entry, { fetchStatus: 'fetching' });
    const replacement = (): Promise<unknown> | undefined =>
      controller.signal.aborted ? this.replacements.get(controller) : undefined;
    const promise: Promise<unknown> = runWithRetry(() => queryFn({ queryKey: entry.key, signal: controller.signal }), retry, retryDelay, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          this.write(entry, { data, error: null, status: 'success', fetchStatus: 'idle', dataUpdatedAt: Date.now(), isInvalidated: false });
        }
        return replacement() ?? data;
      })
      .catch((error: unknown) => {
        const next = replacement();
        if (next) return next;
        if (!controller.signal.aborted) {
          this.write(entry, { error: error instanceof Error ? error : new Error(String(error)), status: 'error', fetchStatus: 'idle' });
        }
        throw error;
      })
      .finally(() => {
        if (entry.promise === promise) entry.promise = undefined;
        this.scheduleGc(entry);
      });
    if (previous) this.replacements.set(previous, promise);
    entry.promise = promise;
    return promise;
  }

  /**
   * Like `fetchQuery`, but never throws.
   *
   * @param options - Key, function and per-query options.
   */
  async prefetchQuery<TData>(options: FetchQueryOptions<TData>): Promise<void> {
    await this.fetchQuery(options).catch(() => undefined);
  }

  /**
   * Re-runs the stored `queryFn` of a key, ignoring freshness.
   *
   * @param key - The query key.
   * @returns The data.
   */
  refetch(key: QueryKey): Promise<unknown> {
    return this.run(this.entry(key));
  }

  private matching(filters: QueryFilters = {}): QueryEntry[] {
    return [...this.cache.values()].filter((entry) => matchesKey(entry.key, filters.queryKey, filters.exact));
  }

  /**
   * Marks matching keys stale and refetches the ones with an enabled observer.
   * A fetch already in flight for such a key is aborted and restarted, since
   * it may predate the change being invalidated (#93).
   *
   * Only keys with an enabled observer (a mounted `useQuery` with `enabled`
   * not `false`) are refetched — the behavior of TanStack Query's default
   * `refetchType: 'active'`. A key with no observer, or only disabled ones,
   * is just marked invalidated, so the next `fetchQuery` or mount refetches
   * it. An in-flight fetch for such a key is neither aborted nor restarted:
   * callers joining it get its answer, which clears the invalidated flag when
   * it lands.
   *
   * @param filters - Key prefix (or exact key).
   */
  async invalidateQueries(filters: QueryFilters = {}): Promise<void> {
    const pending = this.matching(filters).map((entry) => {
      this.write(entry, { isInvalidated: true });
      return this.hasEnabledObserver(entry) ? this.run(entry, true).catch(() => undefined) : undefined;
    });
    await Promise.all(pending);
  }

  /**
   * Aborts in-flight fetches of matching keys; their state is left as it was.
   *
   * @param filters - Key prefix (or exact key).
   */
  async cancelQueries(filters: QueryFilters = {}): Promise<void> {
    for (const entry of this.matching(filters)) {
      if (!entry.controller || entry.controller.signal.aborted) continue;
      entry.controller.abort();
      entry.promise = undefined;
      this.write(entry, { fetchStatus: 'idle' });
    }
  }

  /**
   * Drops matching keys from the cache. Observed keys are reset to the empty
   * state instead, so their `useQuery` stays subscribed. Nothing is refetched,
   * as in TanStack Query: a mounted screen stays `pending` until it remounts,
   * its key changes, or the app calls `invalidateQueries`/`refetch`. An
   * automatic refetch would fire unauthenticated requests (and a 401 →
   * `onUnauthorized` → logout → `clear()` loop) right after sign-out, or put
   * the previous user's data back into the emptied cache.
   *
   * @param filters - Key prefix (or exact key).
   */
  removeQueries(filters: QueryFilters = {}): void {
    for (const entry of this.matching(filters)) {
      entry.controller?.abort();
      entry.promise = undefined;
      clearTimeout(entry.gcTimer);
      if (entry.listeners.size === 0 && this.isCached(entry)) this.cache.delete(hashKey(entry.key));
      this.write(entry, EMPTY_STATE);
    }
  }

  /**
   * Empties the cache (sign-out). Like `removeQueries`, it never refetches:
   * observed keys are left `pending` until the screen remounts or refetches.
   */
  clear(): void {
    this.removeQueries();
  }
}
