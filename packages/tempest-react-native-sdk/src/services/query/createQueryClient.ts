import { QueryClient } from './client/QueryClient';
import type { DefaultOptions } from './client/types';
import { CACHE_TIME, STALE_TIME } from './constants';
import { shouldRetryQuery } from './retryPolicy';

/**
 * Creates a `QueryClient` with the SDK defaults: 5 min `staleTime`, 30 min
 * `gcTime`, `shouldRetryQuery` for queries and no retry for mutations. No
 * refetch on app focus or on reconnect unless `refetchOnAppFocus` /
 * `refetchOnReconnect` is passed here or per query.
 *
 * @param defaultOptions - Overrides merged over the defaults.
 * @returns The client.
 */
export function createQueryClient(defaultOptions?: DefaultOptions): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME.DEFAULT,
        gcTime: CACHE_TIME.DEFAULT,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: false,
        ...(defaultOptions?.queries ?? {}),
      },
      mutations: {
        retry: 0,
        ...(defaultOptions?.mutations ?? {}),
      },
    },
  });
}
