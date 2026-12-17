import { createContext, type ReactNode } from 'react';

import type { FeatureFlagsAdapter } from './types';

/** Context holding the active adapter; read it through `useFeatureFlag` / `useFlagValue`. */
export const FeatureFlagsContext = createContext<FeatureFlagsAdapter | null>(null);

/** Props of {@link FeatureFlagsProvider}. Same as the web SDK. */
export interface FeatureFlagsProviderProps {
  /** The flag backend. */
  adapter: FeatureFlagsAdapter;
  /** The subtree that reads flags. */
  children: ReactNode;
}

/**
 * Inject a feature flags adapter into the tree. Same API as the web SDK.
 *
 * @example
 * <FeatureFlagsProvider adapter={createInMemoryFlags({ initial: { beta: true } })}>
 *   <App />
 * </FeatureFlagsProvider>
 */
export function FeatureFlagsProvider({ adapter, children }: FeatureFlagsProviderProps) {
  return <FeatureFlagsContext.Provider value={adapter}>{children}</FeatureFlagsContext.Provider>;
}
