import type { StorageAdapter } from './types';

/**
 * A {@link StorageAdapter} backed by a `Map`: nothing survives a restart, so
 * it reports `persistent: false`. Meant for tests, previews and for opting a
 * feature out of persistence. Each call creates an independent store.
 *
 * @param initialEntries - Raw string values to start with.
 * @returns The adapter, with `clear` implemented.
 *
 * @example
 * const storage = createMemoryStorage({ '@tempest/theme-preference': '"dark"' });
 */
export function createMemoryStorage(
  initialEntries?: Record<string, string>
): StorageAdapter {
  const store = new Map<string, string>(
    initialEntries ? Object.entries(initialEntries) : undefined
  );

  return {
    persistent: false,
    async getItem(key: string): Promise<string | null> {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    async setItem(key: string, value: string): Promise<void> {
      store.set(key, value);
    },
    async removeItem(key: string): Promise<void> {
      store.delete(key);
    },
    async clear(): Promise<void> {
      store.clear();
    },
  };
}
