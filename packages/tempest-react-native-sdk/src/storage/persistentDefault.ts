import type AsyncStorageStatic from '@react-native-async-storage/async-storage';

import type { StorageAdapter } from './types';

/** Consumers already warned, so each says it once per process. */
const warned = new Set<string>();

/**
 * Load AsyncStorage, or `null` when it cannot be loaded.
 *
 * The `require` is lazy and guarded: the AsyncStorage module throws at import
 * time when its native side is not linked (Expo Go without it, a stale
 * development build), and suites that never persist should not load it.
 *
 * @param onError - Told why the module could not be loaded.
 * @returns The AsyncStorage module, or `null`.
 */
export function loadAsyncStorage(
  onError?: (error: unknown) => void
): typeof AsyncStorageStatic | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-async-storage/async-storage') as {
      default?: typeof AsyncStorageStatic;
    };
    const store = (mod.default ?? mod) as typeof AsyncStorageStatic | undefined;
    return store && typeof store.getItem === 'function' ? store : null;
  } catch (error) {
    onError?.(error);
    return null;
  }
}

/**
 * Wrap AsyncStorage as a `StorageAdapter` reporting `persistent: true`.
 *
 * @param storage - The loaded AsyncStorage module.
 * @returns The adapter.
 */
export function asyncStorageAdapter(storage: typeof AsyncStorageStatic): StorageAdapter {
  return {
    persistent: true,
    getItem: (key) => storage.getItem(key),
    async setItem(key, value) {
      await storage.setItem(key, value);
    },
    async removeItem(key) {
      await storage.removeItem(key);
    },
    async clear() {
      await storage.clear();
    },
  };
}

/**
 * Say once, in development builds, that a consumer keeps its data in memory.
 *
 * @param consumer - The API whose default fell back, e.g. `createDeviceFacts`.
 * @param what - What is lost at restart, e.g. `the device_id`.
 */
export function warnMemoryFallback(consumer: string, what: string): void {
  if (warned.has(consumer)) return;
  warned.add(consumer);
  if (typeof __DEV__ === 'undefined' || !__DEV__) return;
  console.warn(
    `[tempest/storage] ${consumer}: AsyncStorage is unavailable, so ${what} lives in memory and ` +
      'is lost when the app restarts. Install @react-native-async-storage/async-storage ' +
      '(npx expo install @react-native-async-storage/async-storage) or pass `storage`.'
  );
}

/**
 * The persistent store a consumer uses when the app passes none: AsyncStorage
 * when it loads, else `null` after a one-time development warning, so the
 * consumer stays in memory instead of silently losing data at restart.
 *
 * @param consumer - The API asking, for the warning.
 * @param what - What is lost at restart without it, for the warning.
 * @returns The adapter, or `null`.
 */
export function defaultPersistentStorage(consumer: string, what: string): StorageAdapter | null {
  const storage = loadAsyncStorage();
  if (storage) return asyncStorageAdapter(storage);
  warnMemoryFallback(consumer, what);
  return null;
}
