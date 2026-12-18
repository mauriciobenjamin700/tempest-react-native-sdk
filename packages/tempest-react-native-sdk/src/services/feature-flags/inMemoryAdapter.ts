import type { FeatureFlagsAdapter, FlagValue } from './types';

/** Options of {@link createInMemoryFlags}. */
export interface InMemoryFlagsOptions {
  /** Initial flag values. */
  initial?: Record<string, FlagValue>;
}

/**
 * In-memory adapter with a `set` that notifies subscribers. Suitable for
 * tests, local development, or as a fallback while the real provider loads.
 * Same API as the web SDK.
 *
 * @param options - Initial values.
 * @returns An adapter plus `set(key, value)`.
 *
 * @example
 * const flags = createInMemoryFlags({ initial: { 'new-feed': true } });
 * flags.set('new-feed', false);
 */
export function createInMemoryFlags(options: InMemoryFlagsOptions = {}): FeatureFlagsAdapter & {
  set: (key: string, value: FlagValue) => void;
} {
  const flags: Record<string, FlagValue> = { ...(options.initial ?? {}) };
  const listeners = new Set<() => void>();
  const has = (key: string): boolean => Object.prototype.hasOwnProperty.call(flags, key);

  return {
    isEnabled(key, defaultValue = false) {
      return has(key) ? Boolean(flags[key]) : defaultValue;
    },
    get<T extends FlagValue = FlagValue>(key: string, defaultValue?: T): T {
      return (has(key) ? flags[key] : defaultValue) as T;
    },
    onChange(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set(key, value) {
      flags[key] = value;
      for (const listener of listeners) listener();
    },
  };
}
