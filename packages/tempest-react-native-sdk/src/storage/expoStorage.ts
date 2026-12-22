import type AsyncStorageStatic from '@react-native-async-storage/async-storage';

import { createMemoryStorage } from './memoryStorage';
import type { StorageAdapter } from './types';

/**
 * Loads AsyncStorage lazily, returning `null` when it cannot be loaded.
 *
 * The lazy `require` keeps Jest suites that import `@/storage` only for
 * `createMemoryStorage()` from loading the native module. AsyncStorage throws
 * at import time when its native module is not linked (Expo Go without the
 * module, a stale development build, or an unsupported runtime), so the error
 * is caught and reported instead of crashing the provider tree.
 */
function resolveAsyncStorage(): typeof AsyncStorageStatic | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-async-storage/async-storage') as {
      default?: typeof AsyncStorageStatic;
    };
    return (mod.default ?? mod) as typeof AsyncStorageStatic;
  } catch (error) {
    console.warn(
      '[tempest/storage] AsyncStorage native module is unavailable; falling back to in-memory storage. Preferences will not persist across restarts.',
      error
    );
    return null;
  }
}

/**
 * Creates a `StorageAdapter` backed by AsyncStorage.
 *
 * Falls back to `createMemoryStorage()` (with a `console.warn`) when the
 * AsyncStorage native module is missing, so the app keeps working without
 * persistence instead of crashing on startup. The fallback reports
 * `persistent: false`, the AsyncStorage adapter `persistent: true`.
 */
export function createExpoStorage(): StorageAdapter {
  const storage = resolveAsyncStorage();
  if (!storage) {
    return createMemoryStorage();
  }

  return {
    persistent: true,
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
