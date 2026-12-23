import type { StorageAdapter, StorageKey } from './types';

/**
 * Storage keys the SDK itself persists through `UserPreferencesProvider`: the
 * theme preference, the onboarding flag and the user profile. Exported so an
 * app can read or clear them (e.g. on sign-out) without hard-coding strings.
 */
export const STORAGE_KEYS = {
  themePreference: '@tempest/theme-preference',
  hasCompletedOnboarding: '@tempest/has-completed-onboarding',
  userProfile: '@tempest/user-profile',
} as const;

/**
 * A typed handle on one storage key, stored as JSON.
 *
 * `get` resolves `fallback` when the key is missing, unreadable or not valid
 * JSON (it never rejects); `set` and `remove` reject when the adapter does.
 *
 * @param key - The storage key.
 * @param fallback - Value `get` resolves when nothing usable is stored.
 * @param adapter - Where the value lives, e.g. `createExpoStorage()`.
 * @returns The {@link StorageKey}.
 *
 * @example
 * const lastTab = createStorageKey('app:last-tab', 'home', createExpoStorage());
 * await lastTab.set('profile');
 * const tab = await lastTab.get();
 */
export function createStorageKey<T>(
  key: string,
  fallback: T,
  adapter: StorageAdapter
): StorageKey<T> {
  return {
    key,
    async get(): Promise<T> {
      try {
        const raw = await adapter.getItem(key);
        if (raw === null || raw === undefined) {
          return fallback;
        }
        return JSON.parse(raw) as T;
      } catch {
        return fallback;
      }
    },
    async set(value: T): Promise<void> {
      await adapter.setItem(key, JSON.stringify(value));
    },
    async remove(): Promise<void> {
      await adapter.removeItem(key);
    },
  };
}
