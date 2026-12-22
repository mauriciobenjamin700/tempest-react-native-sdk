import { createExpoStorage } from '../../storage/expoStorage';
import { createMemoryStorage } from '../../storage/memoryStorage';
import { type StorageAdapter } from '../../storage/types';

import type { StoreApi, StorePersistApi } from './types';

/**
 * Persistence options of `createStore`. Same fields as the web SDK.
 *
 * Platform divergence on `storage`: `"local"` (default) is AsyncStorage
 * (`localStorage` on web), `"session"` is an in-memory store that lives as long
 * as the JS runtime (mobile has no session storage), and any `StorageAdapter`
 * can be passed directly (for example one backed by `expo-secure-store`).
 * Because native storage is asynchronous, the persisted state is merged in
 * after the first render; use `useStore.persist.hasHydrated()` or
 * `onFinishHydration` to wait for it.
 */
export interface CreateStorePersistOptions<T> {
  name: string;
  storage?: 'local' | 'session' | StorageAdapter;
  partialize?: (state: T) => Partial<T>;
  version?: number;
  migrate?: (persistedState: unknown, version: number) => T | Partial<T> | Promise<T | Partial<T>>;
}

let sessionStorage: StorageAdapter | null = null;

function resolveStorage(storage: CreateStorePersistOptions<unknown>['storage']): StorageAdapter {
  if (storage && typeof storage === 'object') return storage;
  if (storage === 'session') {
    sessionStorage ??= createMemoryStorage();
    return sessionStorage;
  }
  return createExpoStorage();
}

/**
 * Keys whose value differs between two states, for object states.
 *
 * @param state - The new state.
 * @param previous - The previous state.
 * @returns The changed keys; empty when either state is not an object.
 */
function changedKeys(state: unknown, previous: unknown): string[] {
  if (!state || typeof state !== 'object' || !previous || typeof previous !== 'object') return [];
  const next = state as Record<string, unknown>;
  const prev = previous as Record<string, unknown>;
  const keys = new Set([...Object.keys(next), ...Object.keys(prev)]);
  return [...keys].filter((key) => !Object.is(next[key], prev[key]));
}

/**
 * Wires a store to a storage adapter: every change writes
 * `{ state, version }` (Zustand's persisted shape) under `name`, and the
 * stored value is shallow-merged back on hydration, running `migrate` when the
 * stored version differs.
 *
 * A change made while hydration is still reading the storage wins over the
 * stored value for the keys it touched: those keys are left out of the merge,
 * and nothing is written until the merge ran (a write before it would clobber
 * the stored state with the initial one before it is read). The merged state
 * is written once hydration finishes when the app changed anything meanwhile.
 * `onFinishHydration` called after hydration already finished runs the
 * listener right away, and `rehydrate` called while a hydration is running
 * joins it (#93).
 *
 * @param api - The vanilla store to persist.
 * @param options - Persistence options.
 * @returns The hydration controls exposed as `useStore.persist`.
 */
export function attachPersistence<T>(
  api: StoreApi<T>,
  options: CreateStorePersistOptions<T>
): StorePersistApi {
  const { name, partialize = (state: T) => state, version = 0, migrate } = options;
  const storage = resolveStorage(options.storage as CreateStorePersistOptions<unknown>['storage']);
  const finishListeners = new Set<() => void>();
  const touchedDuringHydration = new Set<string>();
  let hydrated = false;
  let hydrating = false;

  const write = (state: T): void => {
    storage
      .setItem(name, JSON.stringify({ state: partialize(state), version }))
      .catch((error: unknown) => console.warn(`[tempest/store] could not persist "${name}"`, error));
  };

  const withoutTouched = (restored: object): Partial<T> =>
    Object.fromEntries(
      Object.entries(restored).filter(([key]) => !touchedDuringHydration.has(key))
    ) as Partial<T>;

  let inFlight: Promise<void> | null = null;

  const hydrate = async (): Promise<void> => {
    hydrated = false;
    touchedDuringHydration.clear();
    let changedMeanwhile = false;
    try {
      const raw = await storage.getItem(name);
      if (raw) {
        const stored = JSON.parse(raw) as { state?: unknown; version?: number };
        const storedVersion = stored.version ?? 0;
        const restored =
          storedVersion !== version && migrate
            ? await migrate(stored.state, storedVersion)
            : stored.state;
        if (restored && typeof restored === 'object') {
          hydrating = true;
          api.setState(withoutTouched(restored));
          hydrating = false;
        }
      }
    } catch (error) {
      console.warn(`[tempest/store] could not hydrate "${name}"`, error);
    } finally {
      hydrating = false;
      hydrated = true;
      changedMeanwhile = touchedDuringHydration.size > 0;
      touchedDuringHydration.clear();
      finishListeners.forEach((listener) => listener());
    }
    if (changedMeanwhile) write(api.getState());
  };

  /**
   * Single-flight hydration: a call while one is running shares its promise
   * instead of starting a second read, which would reset the keys touched
   * during the first and let its merge overwrite them.
   *
   * @returns Resolves once the shared hydration finished.
   */
  const rehydrate = (): Promise<void> => {
    inFlight ??= hydrate().finally(() => {
      inFlight = null;
    });
    return inFlight;
  };

  api.subscribe((state, previous) => {
    if (hydrating) return;
    if (!hydrated) {
      changedKeys(state, previous).forEach((key) => touchedDuringHydration.add(key));
      return;
    }
    write(state);
  });
  void rehydrate();

  return {
    hasHydrated: () => hydrated,
    rehydrate,
    onFinishHydration: (listener) => {
      finishListeners.add(listener);
      if (hydrated) listener();
      return () => {
        finishListeners.delete(listener);
      };
    },
    clearStorage: () => storage.removeItem(name),
  };
}
