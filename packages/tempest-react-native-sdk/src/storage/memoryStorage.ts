import type { StorageAdapter } from './types';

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
