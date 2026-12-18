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
 * Wires a store to a storage adapter: every change writes
 * `{ state, version }` (Zustand's persisted shape) under `name`, and the
 * stored value is shallow-merged back on hydration, running `migrate` when the
 * stored version differs.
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
  let hydrated = false;
  let hydrating = false;

  const write = (state: T): void => {
    if (hydrating) return;
    storage
      .setItem(name, JSON.stringify({ state: partialize(state), version }))
      .catch((error: unknown) => console.warn(`[tempest/store] could not persist "${name}"`, error));
  };

  const rehydrate = async (): Promise<void> => {
    hydrated = false;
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
          api.setState(restored as Partial<T>);
          hydrating = false;
        }
      }
    } catch (error) {
      console.warn(`[tempest/store] could not hydrate "${name}"`, error);
    } finally {
      hydrating = false;
      hydrated = true;
      finishListeners.forEach((listener) => listener());
    }
  };

  api.subscribe((state) => write(state));
  void rehydrate();

  return {
    hasHydrated: () => hydrated,
    rehydrate,
    onFinishHydration: (listener) => {
      finishListeners.add(listener);
      return () => {
        finishListeners.delete(listener);
      };
    },
    clearStorage: () => storage.removeItem(name),
  };
}
