import type { FeatureFlagsAdapter, FlagValue } from './types';

/**
 * Minimal subset of a LaunchDarkly client used by the adapter (the JS client
 * or `@launchdarkly/react-native-client-sdk`, whose `variation`/`on`/`off`
 * have the same shape). The SDK does not depend on LaunchDarkly.
 */
export interface LDClientLike {
  /** Evaluate a flag with a fallback. */
  variation: <T = unknown>(key: string, defaultValue: T) => T;
  /** Subscribe to an event. */
  on?: (event: string, handler: () => void) => void;
  /** Unsubscribe from an event. */
  off?: (event: string, handler: () => void) => void;
}

/** Options of {@link createLaunchDarklyFeatureFlagsAdapter}. */
export interface CreateLaunchDarklyFeatureFlagsAdapterOptions {
  /** The LaunchDarkly client. Required. */
  client: LDClientLike;
}

/**
 * Build a {@link FeatureFlagsAdapter} backed by a LaunchDarkly client the app
 * initialised itself. `onChange` maps to the client's `"change"` event. Same
 * API as the web SDK.
 *
 * @param options - The LaunchDarkly client.
 * @returns The adapter.
 */
export function createLaunchDarklyFeatureFlagsAdapter(
  options: CreateLaunchDarklyFeatureFlagsAdapterOptions
): FeatureFlagsAdapter {
  const { client } = options;
  return {
    isEnabled(key: string, defaultValue = false) {
      return client.variation<boolean>(key, defaultValue) === true;
    },
    get<T extends FlagValue = FlagValue>(key: string, defaultValue?: T): T {
      return client.variation<T>(key, defaultValue as T);
    },
    onChange(listener) {
      const { on, off } = client;
      if (!on || !off) return () => undefined;
      on.call(client, 'change', listener);
      return () => off.call(client, 'change', listener);
    },
  };
}
