import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import { createMemoryStorage } from '../../storage/memoryStorage';
import { STORAGE_KEYS } from '../../storage/keys';
import { type StorageAdapter } from '../../storage/types';
import { UserPreferencesProvider, useUserPreferences, type UserProfile } from '../preferences';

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
  test('keeps the storage captured on mount when an inline storage prop changes', async () => {
    const first = createMemoryStorage({
      [STORAGE_KEYS.themePreference]: JSON.stringify('dark'),
    });
    const firstGetItem = jest.spyOn(first, 'getItem');

    let currentStorage: StorageAdapter = first;
    const wrapper = ({ children }: PropsWithChildren) => (
      <UserPreferencesProvider storage={currentStorage}>
        {children}
      </UserPreferencesProvider>
    );

    const { result, rerender } = await renderHook(() => useUserPreferences(), {
      wrapper,
    });

    await waitFor(() => {
      expect(result.current.isHydrated).toBe(true);
    });
    expect(firstGetItem).toHaveBeenCalledTimes(3);

    const second = createMemoryStorage();
    const secondGetItem = jest.spyOn(second, 'getItem');
    const secondSetItem = jest.spyOn(second, 'setItem');
    currentStorage = second;

    await rerender({});

    expect(result.current.isHydrated).toBe(true);
    expect(result.current.themePreference).toBe('dark');
    expect(firstGetItem).toHaveBeenCalledTimes(3);
    expect(secondGetItem).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.setThemePreference('light');
    });

    expect(secondSetItem).not.toHaveBeenCalled();
    expect(await first.getItem(STORAGE_KEYS.themePreference)).toBe('"light"');
  });

  test('does not let a late hydration overwrite values written meanwhile', async () => {
    const backing = createMemoryStorage({
      [STORAGE_KEYS.themePreference]: JSON.stringify('dark'),
      [STORAGE_KEYS.hasCompletedOnboarding]: JSON.stringify(false),
      [STORAGE_KEYS.userProfile]: JSON.stringify({ displayName: 'Stale' }),
    });

    const gate = createDeferred<void>();
    const delayedStorage: StorageAdapter = {
      async getItem(key) {
        const snapshot = await backing.getItem(key);
        await gate.promise;
        return snapshot;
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

    await act(async () => {
      await result.current.setThemePreference('light');
      await result.current.completeOnboarding();
    });

    await act(async () => {
      gate.resolve();
    });

    await waitFor(() => {
      expect(result.current.isHydrated).toBe(true);
    });

    expect(result.current.themePreference).toBe('light');
    expect(result.current.hasCompletedOnboarding).toBe(true);
    expect(result.current.userProfile).toEqual({ displayName: 'Stale' });
  });

  test('rolls back optimistic state and rejects when persisting fails', async () => {
    const backing = createMemoryStorage({
      [STORAGE_KEYS.themePreference]: JSON.stringify('dark'),
      [STORAGE_KEYS.userProfile]: JSON.stringify({ displayName: 'Marina' }),
    });
    const failure = new Error('disk full');
    const failingStorage: StorageAdapter = {
      getItem: backing.getItem,
      setItem: jest.fn(async () => {
        throw failure;
      }),
      removeItem: jest.fn(async () => {
        throw failure;
      }),
      clear: backing.clear,
    };

    const wrapper = ({ children }: PropsWithChildren) => (
      <UserPreferencesProvider storage={failingStorage}>
        {children}
      </UserPreferencesProvider>
    );

    const { result } = await renderHook(() => useUserPreferences(), { wrapper });

    await waitFor(() => {
      expect(result.current.isHydrated).toBe(true);
    });

    await act(async () => {
      await expect(result.current.setThemePreference('light')).rejects.toBe(
        failure
      );
    });
    expect(result.current.themePreference).toBe('dark');

    await act(async () => {
      await expect(
        result.current.updateProfile({ displayName: 'Changed' })
      ).rejects.toBe(failure);
    });
    expect(result.current.userProfile).toEqual({ displayName: 'Marina' });

    await act(async () => {
      await expect(result.current.resetAll()).rejects.toBe(failure);
    });
    expect(result.current.themePreference).toBe('dark');
    expect(result.current.userProfile).toEqual({ displayName: 'Marina' });
  });

  test('keeps onboarding completed for the session when persisting it fails', async () => {
    const backing = createMemoryStorage();
    const failure = new Error('disk full');
    const failingStorage: StorageAdapter = {
      getItem: backing.getItem,
      setItem: jest.fn(async () => {
        throw failure;
      }),
      removeItem: backing.removeItem,
      clear: backing.clear,
    };

    const wrapper = ({ children }: PropsWithChildren) => (
      <UserPreferencesProvider storage={failingStorage}>
        {children}
      </UserPreferencesProvider>
    );

    const { result } = await renderHook(() => useUserPreferences(), { wrapper });

    await waitFor(() => {
      expect(result.current.isHydrated).toBe(true);
    });

    await act(async () => {
      await expect(result.current.completeOnboarding()).rejects.toBe(failure);
    });
    expect(result.current.hasCompletedOnboarding).toBe(true);
  });
});
