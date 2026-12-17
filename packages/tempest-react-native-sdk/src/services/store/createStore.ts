import { useCallback, useSyncExternalStore } from 'react';

import { attachPersistence, type CreateStorePersistOptions } from './persist';
import type { StateCreator, UseBoundStore } from './types';
import { createVanillaStore } from './vanilla';

/** Options accepted by {@link createStore}. */
export interface CreateStoreOptions<T> {
  persist?: CreateStorePersistOptions<T>;
}

const identity = <T,>(state: T): T => state;

/**
 * Creates a typed global store with optional persistence. Same signature and
 * hook shape as the web SDK `createStore` (which wraps Zustand).
 *
 * Divergence: Zustand is not a dependency of the native SDK, so the store is a
 * Zustand-compatible implementation over `useSyncExternalStore` (same
 * `getState`/`setState`/`subscribe`/`getInitialState` API and the same
 * `useStore(selector)` hook). Middlewares other than `persist` are not
 * supported. A selector must return a stable value (a field, not a new object)
 * or it re-renders on every change.
 *
 * @param initializer - The `(set, get, api) => state` initializer.
 * @param options - Optional persistence configuration.
 * @returns A bound hook carrying the store API.
 */
export function createStore<T>(
  initializer: StateCreator<T>,
  options: CreateStoreOptions<T> = {}
): UseBoundStore<T> {
  const api = createVanillaStore(initializer);

  function useBoundStore<U>(selector: (state: T) => U = identity as (state: T) => U): U {
    const getSnapshot = useCallback(() => selector(api.getState()), [selector]);
    const getServerSnapshot = useCallback(() => selector(api.getInitialState()), [selector]);
    return useSyncExternalStore(api.subscribe, getSnapshot, getServerSnapshot);
  }

  const bound = Object.assign(useBoundStore, api) as UseBoundStore<T>;
  if (options.persist) {
    bound.persist = attachPersistence(api, options.persist);
  }
  return bound;
}
