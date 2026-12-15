import type { FeatureFlagsAdapter, FlagValue } from './types';

/**
 * Minimal subset of `@growthbook/growthbook` used by the adapter. The SDK
 * does not depend on GrowthBook: pass your own instance.
 */
export interface GrowthBookLike {
  /** Whether a feature is on. */
  isOn: (key: string) => boolean;
  /** A feature's value with a fallback. */
  getFeatureValue: <T>(key: string, defaultValue: T) => T;
  /** Registers a renderer fired whenever GrowthBook re-evaluates features. */
  setRenderer?: (renderer: () => void) => void;
}

/** Options of {@link createGrowthBookFeatureFlagsAdapter}. */
export interface CreateGrowthBookFeatureFlagsAdapterOptions {
  /** The GrowthBook instance. Required. */
  growthbook: GrowthBookLike;
}

/**
 * Build a {@link FeatureFlagsAdapter} backed by a GrowthBook instance the app
 * initialised itself. `onChange` installs GrowthBook's single renderer once
 * and fans it out to every listener. Same API as the web SDK.
 *
 * @param options - The GrowthBook instance.
 * @returns The adapter.
 */
export function createGrowthBookFeatureFlagsAdapter(
  options: CreateGrowthBookFeatureFlagsAdapterOptions
): FeatureFlagsAdapter {
  const { growthbook } = options;
  const listeners = new Set<() => void>();
  let rendererInstalled = false;

  function ensureRenderer(): void {
    if (rendererInstalled || !growthbook.setRenderer) return;
    rendererInstalled = true;
    growthbook.setRenderer(() => {
      for (const listener of listeners) listener();
    });
  }

  return {
    isEnabled(key: string, defaultValue = false) {
      const value = growthbook.isOn(key);
      return typeof value === 'boolean' ? value : defaultValue;
    },
    get<T extends FlagValue = FlagValue>(key: string, defaultValue?: T): T {
      return growthbook.getFeatureValue(key, defaultValue as T);
    },
    onChange(listener) {
      ensureRenderer();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
