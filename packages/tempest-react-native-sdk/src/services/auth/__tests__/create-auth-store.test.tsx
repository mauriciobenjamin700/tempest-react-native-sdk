import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createMemoryStorage } from '../../../storage/memoryStorage';

import { createAuthStore } from '../create-auth-store';
import { createSecureStorage, toSecureStoreKey } from '../secure-storage';

jest.mock('expo-secure-store', () => {
  const values = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => values.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      values.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      values.delete(key);
    }),
  };
});

type User = { id: string };

describe('createAuthStore', () => {
  it('persists a session and rehydrates it in a new store', async () => {
    const storage = createMemoryStorage();
    const first = createAuthStore<User>({ storage, name: 'auth' });
    await waitFor(() => expect(first.persist.hasHydrated()).toBe(true));
    first.getState().setSession({ user: { id: 'u1' }, token: 't1' });
    expect(first.getState().isAuthenticated).toBe(true);
    await waitFor(async () => expect(await storage.getItem('auth')).toContain('t1'));

    const second = createAuthStore<User>({ storage, name: 'auth' });
    await new Promise<void>((resolve) => second.persist.onFinishHydration(resolve));
    expect(second.getState()).toMatchObject({ user: { id: 'u1' }, token: 't1', isAuthenticated: true });
  });

  it('does not let a late hydration overwrite a session set meanwhile', async () => {
    const storage = createMemoryStorage({ auth: JSON.stringify({ state: { user: null, token: 'old' } }) });
    const store = createAuthStore<User>({ storage, name: 'auth' });
    store.getState().setToken('fresh');
    await new Promise<void>((resolve) => store.persist.onFinishHydration(resolve));
    expect(store.getState().token).toBe('fresh');
  });

  it('logout clears state and storage, and the hook re-renders with a selector', async () => {
    const storage = createMemoryStorage();
    const store = createAuthStore<User>({ storage, name: 'auth', initialToken: 'x' });
    const { result } = await renderHook(() => store((state) => state.isAuthenticated));
    expect(result.current).toBe(true);
    await act(async () => store.getState().logout());
    expect(result.current).toBe(false);
    expect(await storage.getItem('auth')).toBeNull();
  });

  it('defaults to the secure store with sanitized keys', async () => {
    const SecureStore = jest.requireMock('expo-secure-store') as { setItemAsync: jest.Mock };
    const store = createAuthStore<User>({ name: 'my app/auth' });
    store.getState().setToken('secret');
    await waitFor(() =>
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('my_app_auth', expect.stringContaining('secret'), undefined)
    );
  });
});

describe('createSecureStorage', () => {
  it('round-trips values through expo-secure-store', async () => {
    const storage = createSecureStorage();
    await storage.setItem('a:b', 'v');
    expect(await storage.getItem('a:b')).toBe('v');
    await storage.removeItem('a:b');
    expect(await storage.getItem('a:b')).toBeNull();
    expect(toSecureStoreKey('a:b c')).toBe('a_b_c');
  });
});
