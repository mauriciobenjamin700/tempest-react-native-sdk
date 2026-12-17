import type { StorageAdapter, StorageKey } from './types';

export const STORAGE_KEYS = {
  themePreference: '@tempest/theme-preference',
  hasCompletedOnboarding: '@tempest/has-completed-onboarding',
  userProfile: '@tempest/user-profile',
} as const;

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
