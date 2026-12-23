import { createMemoryStorage } from './memoryStorage';
import { asyncStorageAdapter, loadAsyncStorage } from './persistentDefault';
import type { StorageAdapter } from './types';

/**
 * Creates a `StorageAdapter` backed by AsyncStorage.
 *
 * AsyncStorage is loaded lazily, so Jest suites that import `@/storage` only
 * for `createMemoryStorage()` never load the native module. It throws at
 * import time when its native module is not linked (Expo Go without the
 * module, a stale development build, or an unsupported runtime); then this
 * falls back to `createMemoryStorage()` with a `console.warn`, so the app
 * keeps working without persistence instead of crashing on startup. The
 * fallback reports `persistent: false`, the AsyncStorage adapter
 * `persistent: true`.
 */
export function createExpoStorage(): StorageAdapter {
  const storage = loadAsyncStorage((error) => {
    console.warn(
      '[tempest/storage] AsyncStorage native module is unavailable; falling back to in-memory storage. Preferences will not persist across restarts.',
      error
    );
  });
  return storage ? asyncStorageAdapter(storage) : createMemoryStorage();
}
