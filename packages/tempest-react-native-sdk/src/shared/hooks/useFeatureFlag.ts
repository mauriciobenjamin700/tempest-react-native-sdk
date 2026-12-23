import { useCallback, useContext, useSyncExternalStore } from 'react';

import { FeatureFlagsContext } from '../../services/feature-flags/FeatureFlagsProvider';
import { type FeatureFlagsAdapter } from '../../services/feature-flags/types';
import { MissingProviderError } from '../utils/missingProviderError';

/**
 * Read the adapter of the nearest `FeatureFlagsProvider`.
 *
 * @returns The adapter.
 * @throws {MissingProviderError} When no provider is mounted above.
 */
export function useFeatureFlagsAdapter(): FeatureFlagsAdapter {
  const adapter = useContext(FeatureFlagsContext);
  if (!adapter) throw new MissingProviderError('useFeatureFlag', 'FeatureFlagsProvider', 'useFeatureFlag requires <FeatureFlagsProvider>');
  return adapter;
}

/**
 * Subscribe function for `useSyncExternalStore`, stable per adapter so the
 * subscription is not torn down on every render.
 *
 * @param adapter - The active adapter.
 * @returns The subscribe function.
 */
export function useFlagSubscription(
  adapter: FeatureFlagsAdapter
): (listener: () => void) => () => void {
  return useCallback(
    (listener: () => void) => (adapter.onChange ? adapter.onChange(listener) : () => undefined),
    [adapter]
  );
}

/**
 * Read a boolean flag and re-render when the adapter fires `onChange`. Same
 * API as the web SDK.
 *
 * @param key - Flag key.
 * @param defaultValue - Value when the flag is unknown. Default `false`.
 * @returns Whether the flag is on.
 *
 * @example
 * const showNewFeed = useFeatureFlag('new-feed', false);
 */
export function useFeatureFlag(key: string, defaultValue = false): boolean {
  const adapter = useFeatureFlagsAdapter();
  const subscribe = useFlagSubscription(adapter);
  const get = (): boolean => adapter.isEnabled(key, defaultValue);
  return useSyncExternalStore(subscribe, get, get);
}
