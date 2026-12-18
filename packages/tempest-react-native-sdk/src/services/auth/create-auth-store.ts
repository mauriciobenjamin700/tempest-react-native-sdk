import { useSyncExternalStore } from 'react';

import type { StorageAdapter } from '../../storage/types';

import { createSecureStorage } from './secure-storage';

/** State and actions of the store built by {@link createAuthStore}. */
export interface AuthState<TUser> {
  user: TUser | null;
  token: string | null;
  isAuthenticated: boolean;
  setSession: (session: { user: TUser; token: string }) => void;
  setUser: (user: TUser | null) => void;
  setToken: (token: string | null) => void;
  logout: () => void;
}

/** Options of {@link createAuthStore}. */
export interface CreateAuthStoreOptions<TUser> {
  /** Persist key used in storage (default: `"tempest-auth"`). */
  name?: string;
  /**
   * Where to persist `user` and `token`. Native divergence: the web SDK takes
   * `"local" | "session"`; here it is a `StorageAdapter`, defaulting to
   * `createSecureStorage()` (Keychain / Keystore). Pass `null` to keep the
   * session in memory only.
   */
  storage?: StorageAdapter | null;
  /** Initial user. */
  initialUser?: TUser | null;
  /** Initial token. */
  initialToken?: string | null;
}

/** Hydration controls, shaped like zustand's `persist` API. */
export interface AuthStorePersistApi {
  /** Re-read the persisted session. */
  rehydrate: () => Promise<void>;
  /** Whether the first read from storage has finished. */
  hasHydrated: () => boolean;
  /** Call `listener` once hydration finishes. Returns an unsubscribe function. */
  onFinishHydration: (listener: () => void) => () => void;
}

/** The hook returned by {@link createAuthStore}, with zustand-style statics. */
export interface AuthStoreHook<TUser> {
  (): AuthState<TUser>;
  <TSelected>(selector: (state: AuthState<TUser>) => TSelected): TSelected;
  getState: () => AuthState<TUser>;
  setState: (partial: Partial<Pick<AuthState<TUser>, 'user' | 'token'>>) => void;
  subscribe: (listener: (state: AuthState<TUser>) => void) => () => void;
  persist: AuthStorePersistApi;
}

type Snapshot<TUser> = { user: TUser | null; token: string | null };

/**
 * Build a typed auth store persisted to the device's secure storage. Each app
 * passes its own `TUser` so the SDK does not own the user model.
 *
 * Same call shape as the web SDK (`useAuthStore()`, `useAuthStore(selector)`,
 * `useAuthStore.getState()`), built on `useSyncExternalStore` instead of
 * zustand. Native divergence: secure storage is asynchronous, so the persisted
 * session arrives after the first render — gate the first screen on
 * `useAuthStore.persist.hasHydrated()` / `onFinishHydration`. A session set
 * before hydration finishes is kept: the stored copy never overwrites it.
 *
 * @param options - Persist key, storage and initial values.
 * @returns The store hook.
 *
 * @example
 * const useAuthStore = createAuthStore<UserResponse>();
 * const token = useAuthStore((state) => state.token);
 */
export function createAuthStore<TUser>(
  options: CreateAuthStoreOptions<TUser> = {}
): AuthStoreHook<TUser> {
  const name = options.name ?? 'tempest-auth';
  const storage = options.storage === undefined ? createSecureStorage() : options.storage;
  const listeners = new Set<(state: AuthState<TUser>) => void>();
  const hydrationListeners = new Set<() => void>();
  let hydrated = storage === null;
  let touched = false;
  let state: AuthState<TUser>;

  function persist(snapshot: Snapshot<TUser>): void {
    if (!storage) return;
    const write =
      snapshot.token === null && snapshot.user === null
        ? storage.removeItem(name)
        : storage.setItem(name, JSON.stringify({ state: snapshot, version: 0 }));
    write.catch(() => undefined);
  }

  function apply(next: Snapshot<TUser>, save: boolean): void {
    state = { ...state, ...next, isAuthenticated: Boolean(next.token) };
    if (save) {
      touched = true;
      persist(next);
    }
    listeners.forEach((listener) => listener(state));
  }

  state = {
    user: options.initialUser ?? null,
    token: options.initialToken ?? null,
    isAuthenticated: Boolean(options.initialToken),
    setSession: ({ user, token }) => apply({ user, token }, true),
    setUser: (user) => apply({ user, token: state.token }, true),
    setToken: (token) => apply({ user: state.user, token }, true),
    logout: () => apply({ user: null, token: null }, true),
  };

  async function rehydrate(): Promise<void> {
    if (!storage) return;
    try {
      const raw = await storage.getItem(name);
      const parsed = raw ? (JSON.parse(raw) as { state?: Partial<Snapshot<TUser>> }) : null;
      if (parsed?.state && !touched) {
        apply({ user: parsed.state.user ?? null, token: parsed.state.token ?? null }, false);
      }
    } catch {
      storage.removeItem(name).catch(() => undefined);
    } finally {
      hydrated = true;
      hydrationListeners.forEach((listener) => listener());
      hydrationListeners.clear();
    }
  }

  const subscribe = (listener: (next: AuthState<TUser>) => void): (() => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const getState = (): AuthState<TUser> => state;

  function useAuthStore<TSelected>(selector?: (current: AuthState<TUser>) => TSelected) {
    const snapshot = useSyncExternalStore(subscribe, getState, getState);
    return selector ? selector(snapshot) : snapshot;
  }

  const hook = useAuthStore as AuthStoreHook<TUser>;
  hook.getState = getState;
  hook.subscribe = subscribe;
  hook.setState = (partial) =>
    apply(
      {
        user: 'user' in partial ? (partial.user ?? null) : state.user,
        token: 'token' in partial ? (partial.token ?? null) : state.token,
      },
      true
    );
  hook.persist = {
    rehydrate,
    hasHydrated: () => hydrated,
    onFinishHydration: (listener) => {
      if (hydrated) {
        listener();
        return () => undefined;
      }
      hydrationListeners.add(listener);
      return () => hydrationListeners.delete(listener);
    },
  };
  void rehydrate();
  return hook;
}
