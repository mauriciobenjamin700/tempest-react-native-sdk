import { useSyncExternalStore } from 'react';

import type { FlagValue } from '../../services/feature-flags/types';

import { useFeatureFlagsAdapter, useFlagSubscription } from './useFeatureFlag';

/**
 * Read a typed flag value (string, number, boolean or null) and re-render on
 * change. Same API as the web SDK.
 *
 * @param key - Flag key.
 * @param defaultValue - Value when the flag is unknown.
 * @returns The flag value.
 *
 * @example
 * const variant = useFlagValue<string>('checkout-variant', 'a');
 */
export function useFlagValue<T extends FlagValue = FlagValue>(key: string, defaultValue?: T): T {
  const adapter = useFeatureFlagsAdapter();
  const subscribe = useFlagSubscription(adapter);
  const get = (): T => adapter.get<T>(key, defaultValue);
  return useSyncExternalStore(subscribe, get, get);
}
