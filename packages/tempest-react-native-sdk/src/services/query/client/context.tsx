import { createContext, useContext, useEffect, type ReactNode } from 'react';

import { MissingProviderError } from '../../../shared/utils/missingProviderError';

import type { QueryClient } from './QueryClient';

const QueryClientContext = createContext<QueryClient | null>(null);

/** Props of `QueryClientProvider`. */
export interface QueryClientProviderProps {
  client: QueryClient;
  children?: ReactNode;
}

/**
 * Publishes a `QueryClient` to `useQuery`, `useMutation` and the data hooks,
 * and mounts it (`client.mount()`) while rendered, so `refetchOnAppFocus` and
 * `refetchOnReconnect` work. Prefer `QueryProvider`, which creates the client
 * with the SDK defaults.
 *
 * @param props - The client and children.
 * @returns The provider.
 */
export function QueryClientProvider({ client, children }: QueryClientProviderProps) {
  useEffect(() => {
    client.mount();
    return () => client.unmount();
  }, [client]);
  return <QueryClientContext.Provider value={client}>{children}</QueryClientContext.Provider>;
}

/**
 * Reads the nearest `QueryClient`.
 *
 * @returns The client.
 * @throws {MissingProviderError} Outside a `QueryProvider`/`QueryClientProvider`.
 */
export function useQueryClient(): QueryClient {
  const client = useContext(QueryClientContext);
  if (!client) {
    throw new MissingProviderError(
      'useQueryClient',
      'QueryProvider',
      'No QueryClient set: wrap the tree in <QueryProvider>.'
    );
  }
  return client;
}
