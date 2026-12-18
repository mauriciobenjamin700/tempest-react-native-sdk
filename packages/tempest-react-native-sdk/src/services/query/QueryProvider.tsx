import { useState, type ReactNode } from 'react';

import { QueryClientProvider } from './client/context';
import type { QueryClient } from './client/QueryClient';
import type { DefaultOptions } from './client/types';
import { createQueryClient } from './createQueryClient';

/** Props of `QueryProvider`. */
export interface QueryProviderProps {
  children: ReactNode;
  /** Bring your own client (tests, sharing it with non-React code). */
  client?: QueryClient;
  /** Overrides for the client created when `client` is omitted. */
  defaultOptions?: DefaultOptions;
}

/**
 * Mounts the query client for `useQuery`, `useMutation`, the pagination
 * hooks and the data hooks. The client is created once per mount.
 *
 * @param props - Children, client and defaults.
 * @returns The provider.
 */
export function QueryProvider({ children, client, defaultOptions }: QueryProviderProps) {
  const [internalClient] = useState<QueryClient>(() => client ?? createQueryClient(defaultOptions));
  return <QueryClientProvider client={internalClient}>{children}</QueryClientProvider>;
}
