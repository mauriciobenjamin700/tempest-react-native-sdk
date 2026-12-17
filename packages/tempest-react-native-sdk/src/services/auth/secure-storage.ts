import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { createExpoStorage } from '../../storage/expoStorage';
import { type StorageAdapter } from '../../storage/types';

/** Options of {@link createSecureStorage}. */
export interface SecureStorageOptions {
  /** Forwarded to every `expo-secure-store` call (keychain service, biometrics…). */
  secureStoreOptions?: SecureStore.SecureStoreOptions;
  /**
   * Storage used where the platform has no secure store (web). Default:
   * `createExpoStorage()` (AsyncStorage → `localStorage`).
   */
  fallback?: StorageAdapter;
}

/**
 * Make a key acceptable to `expo-secure-store`, which only takes alphanumeric
 * characters, `.`, `-` and `_`.
 *
 * @param key - Any storage key.
 * @returns The key with every other character replaced by `_`.
 */
export function toSecureStoreKey(key: string): string {
  return key.replace(/[^A-Za-z0-9._-]/g, '_');
}

/**
 * A {@link StorageAdapter} backed by the Keychain (iOS) / Keystore (Android)
 * through `expo-secure-store` — the native home for tokens, which the web SDK
 * keeps in `localStorage`.
 *
 * Keys are sanitized with {@link toSecureStoreKey}. On web, where there is no
 * secure store, it delegates to `fallback` — the same exposure the web SDK has.
 * `clear()` is not supported by the secure store and is omitted.
 *
 * @param options - Secure-store options and the web fallback.
 * @returns The storage adapter.
 */
export function createSecureStorage(options: SecureStorageOptions = {}): StorageAdapter {
  if (Platform.OS === 'web') return options.fallback ?? createExpoStorage();
  const storeOptions = options.secureStoreOptions;
  return {
    getItem: (key) => SecureStore.getItemAsync(toSecureStoreKey(key), storeOptions),
    setItem: (key, value) => SecureStore.setItemAsync(toSecureStoreKey(key), value, storeOptions),
    removeItem: (key) => SecureStore.deleteItemAsync(toSecureStoreKey(key), storeOptions),
  };
}
