import type AsyncStorageStatic from '@react-native-async-storage/async-storage';

import type { StorageAdapter } from './types';

function resolveAsyncStorage(): typeof AsyncStorageStatic {
  // Lazy require avoids crashing Jest suites that import `@/storage` with `createMemoryStorage()`.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('@react-native-async-storage/async-storage') as {
    default?: typeof AsyncStorageStatic;
  };
  return (mod.default ?? mod) as typeof AsyncStorageStatic;
}

export function createExpoStorage(): StorageAdapter {
  const storage = resolveAsyncStorage();

  return {
    async getItem(key: string): Promise<string | null> {
      return storage.getItem(key);
    },
    async setItem(key: string, value: string): Promise<void> {
      await storage.setItem(key, value);
    },
    async removeItem(key: string): Promise<void> {
      await storage.removeItem(key);
    },
    async clear(): Promise<void> {
      await storage.clear();
    },
  };
}
