import { createContext, useContext, type ReactNode } from 'react';

import { MissingProviderError } from '../../shared/utils/missingProviderError';

import type { DataProvider } from './createDataProvider';

const DataProviderContext = createContext<DataProvider | null>(null);

/** Props of `TempestDataProvider`. */
export interface TempestDataProviderProps {
  provider: DataProvider;
  children: ReactNode;
}

/**
 * Publishes a `DataProvider` to `useList`, `useOne` and the mutation hooks.
 * Mount it inside a `QueryProvider`.
 *
 * @param props - Provider and children.
 * @returns The context provider.
 */
export function TempestDataProvider({ provider, children }: TempestDataProviderProps) {
  return <DataProviderContext.Provider value={provider}>{children}</DataProviderContext.Provider>;
}

/**
 * Reads the nearest `DataProvider`.
 *
 * @returns The provider.
 * @throws {MissingProviderError} Outside a `TempestDataProvider`.
 */
export function useDataProvider(): DataProvider {
  const provider = useContext(DataProviderContext);
  if (!provider) {
    throw new MissingProviderError(
      'useDataProvider',
      'TempestDataProvider',
      'useDataProvider must be used within a <TempestDataProvider>'
    );
  }
  return provider;
}
