import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import {
  createMemoryStorage,
  STORAGE_KEYS,
  type StorageAdapter,
} from '@/storage';
import {
  UserPreferencesProvider,
  useUserPreferences,
  type UserProfile,
} from '@/store';

function createDeferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe('UserPreferencesProvider', () => {
  test('hydrates persisted onboarding flag and themePreference from storage', async () => {
    const backing = createMemoryStorage({
      [STORAGE_KEYS.hasCompletedOnboarding]: JSON.stringify(true),
      [STORAGE_KEYS.themePreference]: JSON.stringify('dark'),
      [STORAGE_KEYS.userProfile]: JSON.stringify({
        displayName: 'Marina',
        email: 'marina@tempest.dev',
      }),
    });

    const gate = createDeferred<void>();
    const delayedStorage: StorageAdapter = {
      async getItem(key) {
        await gate.promise;
        return backing.getItem(key);
      },
      setItem: backing.setItem,
      removeItem: backing.removeItem,
      clear: backing.clear,
    };

    const wrapper = ({ children }: PropsWithChildren) => (
      <UserPreferencesProvider storage={delayedStorage}>
        {children}
      </UserPreferencesProvider>
    );

    const { result } = await renderHook(() => useUserPreferences(), { wrapper });

    expect(result.current.isHydrated).toBe(false);

    await act(async () => {
      gate.resolve();
    });

    await waitFor(() => {
      expect(result.current.isHydrated).toBe(true);
    });

    expect(result.current.hasCompletedOnboarding).toBe(true);
    expect(result.current.themePreference).toBe('dark');
    expect(result.current.userProfile).toEqual({
      displayName: 'Marina',
      email: 'marina@tempest.dev',
    });
  });

  test('completeOnboarding and resetOnboarding update state and storage', async () => {
    const storage = createMemoryStorage();
    const wrapper = ({ children }: PropsWithChildren) => (
      <UserPreferencesProvider storage={storage}>
        {children}
      </UserPreferencesProvider>
    );

    const { result } = await renderHook(() => useUserPreferences(), { wrapper });

    await waitFor(() => {
      expect(result.current.isHydrated).toBe(true);
    });
    expect(result.current.hasCompletedOnboarding).toBe(false);

    await act(async () => {
      await result.current.completeOnboarding();
    });

    expect(result.current.hasCompletedOnboarding).toBe(true);
    expect(
      await storage.getItem(STORAGE_KEYS.hasCompletedOnboarding)
    ).toBe('true');

    await act(async () => {
      await result.current.resetOnboarding();
    });

    expect(result.current.hasCompletedOnboarding).toBe(false);
    expect(
      await storage.getItem(STORAGE_KEYS.hasCompletedOnboarding)
    ).toBe('false');
  });

  test('updateProfile merges partial profile updates', async () => {
    const storage = createMemoryStorage();
    const defaultProfile: UserProfile = {
      displayName: 'Initial User',
      email: 'user@tempest.dev',
    };

    const wrapper = ({ children }: PropsWithChildren) => (
      <UserPreferencesProvider
        storage={storage}
        defaultProfile={defaultProfile}>
        {children}
      </UserPreferencesProvider>
    );

    const { result } = await renderHook(() => useUserPreferences(), { wrapper });

    await waitFor(() => {
      expect(result.current.isHydrated).toBe(true);
    });

    await act(async () => {
      await result.current.updateProfile({ displayName: 'Ana Paula' });
    });

    expect(result.current.userProfile).toEqual({
      displayName: 'Ana Paula',
      email: 'user@tempest.dev',
    });

    const persisted = await storage.getItem(STORAGE_KEYS.userProfile);
    expect(JSON.parse(persisted ?? '{}')).toEqual({
      displayName: 'Ana Paula',
      email: 'user@tempest.dev',
    });
  });

  test('setThemePreference and resetAll persist and clear stored values', async () => {
    const storage = createMemoryStorage();
    const wrapper = ({ children }: PropsWithChildren) => (
      <UserPreferencesProvider
        storage={storage}
        initialThemePreference="light"
        defaultProfile={{ displayName: 'Guest' }}>
        {children}
      </UserPreferencesProvider>
    );

    const { result } = await renderHook(() => useUserPreferences(), { wrapper });

    await waitFor(() => {
      expect(result.current.isHydrated).toBe(true);
    });

    await act(async () => {
      await result.current.setThemePreference('dark');
      await result.current.completeOnboarding();
      await result.current.updateProfile({ displayName: 'Changed' });
    });

    expect(result.current.themePreference).toBe('dark');
    expect(result.current.hasCompletedOnboarding).toBe(true);
    expect(result.current.userProfile.displayName).toBe('Changed');

    await act(async () => {
      await result.current.resetAll();
    });

    expect(result.current.themePreference).toBe('light');
    expect(result.current.hasCompletedOnboarding).toBe(false);
    expect(result.current.userProfile).toEqual({ displayName: 'Guest' });
    expect(await storage.getItem(STORAGE_KEYS.themePreference)).toBeNull();
    expect(
      await storage.getItem(STORAGE_KEYS.hasCompletedOnboarding)
    ).toBeNull();
    expect(await storage.getItem(STORAGE_KEYS.userProfile)).toBeNull();
  });

  test('hydrates safely with defaults when storage contains corrupted JSON', async () => {
    const storage = createMemoryStorage({
      [STORAGE_KEYS.themePreference]: '{broken',
      [STORAGE_KEYS.hasCompletedOnboarding]: 'not-json',
      [STORAGE_KEYS.userProfile]: '[corrupted',
    });

    const wrapper = ({ children }: PropsWithChildren) => (
      <UserPreferencesProvider
        storage={storage}
        initialThemePreference="system"
        defaultProfile={{ displayName: 'Safe Default' }}>
        {children}
      </UserPreferencesProvider>
    );

    const { result } = await renderHook(() => useUserPreferences(), { wrapper });

    await waitFor(() => {
      expect(result.current.isHydrated).toBe(true);
    });

    expect(result.current.themePreference).toBe('system');
    expect(result.current.hasCompletedOnboarding).toBe(false);
    expect(result.current.userProfile).toEqual({ displayName: 'Safe Default' });
  });
});
