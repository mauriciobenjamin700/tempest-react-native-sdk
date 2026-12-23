import type { StorageAdapter } from '../../storage/types';
import {
  createApiClient,
  type ApiClient,
  type ApiClientConfig,
  type RequestAuthContext,
} from '../http';
import { TempestApiError } from '../http/errors';
import { SessionSupersededError } from './with-session';
import {
  createAuthStore,
  type AuthState,
  type AuthStoreHook,
} from './create-auth-store';
import { createSecureStorage } from './secure-storage';

/** Standard token payload returned by Tempest login/refresh endpoints. */
export interface TempestTokenResponse {
  access_token: string;
  refresh_token?: string;
  token_type?: string;
}

/** Reason passed to `onSessionEnd` when an auth session finishes. */
export type TempestSessionEnd = 'logout' | 'refresh-failed' | 'unauthorized';

/**
 * Thrown when a login or refresh response is missing a valid non-empty
 * `access_token` string (preventing half-installed sessions; see
 * `tempest-react-sdk#914`).
 */
export class InvalidAuthResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidAuthResponseError';
  }
}

/** Configuration for {@link createTempestAuth}. */
export interface CreateTempestAuthOptions<TUser> {
  /** Base URL of the API. */
  baseURL: string;
  /** Optional path prefix forwarded to `createApiClient`. */
  prefix?: string;
  /** Login endpoint path. Defaults to `"/api/auth/login"`. */
  loginPath?: string;
  /** Refresh endpoint path. Defaults to `"/api/auth/refresh"`. */
  refreshPath?: string;
  /** Optional server-side revocation endpoint path. */
  logoutPath?: string;
  /** Optional callback fired when remote logout revocation fails. */
  onLogoutError?: (error: unknown) => void;
  /** Optional endpoint fetched after login/restore to load the current user. */
  mePath?: string;
  /** Key prefix for persisted store and refresh token. Defaults to `"tempest-auth"`. */
  storeName?: string;
  /**
   * Native storage adapter for persisting session state and refresh token.
   * Defaults to `createSecureStorage()` (Keychain / Keystore via
   * `expo-secure-store`). Pass `null` for in-memory only.
   */
  storage?: StorageAdapter | null;
  /** Custom fetch implementation forwarded to `createApiClient`. */
  fetcher?: ApiClientConfig['fetcher'];
  /** Custom token response parser. Defaults to strict `access_token` validation. */
  parseTokens?: (data: unknown) => { token: string; refreshToken?: string };
  /** Custom user parser applied to the `mePath` (or login) payload. */
  parseUser?: (data: unknown) => TUser;
  /** Builds the JSON body sent to `refreshPath` and `logoutPath`. */
  refreshBody?: (refreshToken: string | null) => unknown;
  /** Called whenever a session ends. */
  onSessionEnd?: (reason: TempestSessionEnd) => void;
}

/** Return value of {@link createTempestAuth}. */
export interface TempestAuth<TUser, TCredentials = { email: string; password: string }> {
  useAuthStore: AuthStoreHook<TUser>;
  api: ApiClient;
  login: (credentials: TCredentials) => Promise<TUser | null>;
  logout: () => Promise<void>;
  refresh: () => Promise<string>;
  /**
   * Attempts to restore a session from the persisted refresh token.
   *
   * The refresh goes through the same single-flight as `refresh()` and commits
   * the rotated refresh token and the access token before `mePath` is fetched,
   * so a request retried after a 401 during the restore already sees the new
   * token and a rotated refresh token is never lost. A 401/403 or a malformed
   * response clears the session; a network error or 5xx keeps it (offline
   * launch must not sign the user out), including a transient `mePath`
   * failure, which leaves the rotated token installed and keeps whatever user
   * the store already had (it is not replaced).
   *
   * Returns the user only when `mePath` is set and answered. `null` therefore
   * does not mean "no session": inspect `getToken() !== null`.
   */
  restore: () => Promise<TUser | null>;
  /**
   * Installs a session whose tokens came from somewhere other than `login()`:
   * an OAuth callback (`exchangeOAuthCallback`), a magic link, a sign-up that
   * answers with tokens.
   *
   * Commits exactly like `login()`: the refresh token is persisted (or the
   * previous one removed when `refreshToken` is absent), the store is updated
   * and its subscribers notified, and the session epoch moves, so a refresh,
   * restore or login still in flight from the previous session can no longer
   * install its tokens over this one (it rejects with
   * `SessionSupersededError`). Without `user`, the user is loaded from
   * `mePath` with the new token (through `parseUser` when set); without
   * either, only the token is installed. A `mePath` failure installs nothing
   * and rejects, and a `logout()` while the user loads makes it reject with
   * `SessionSupersededError`.
   *
   * @param session - The access token, the optional refresh token and user.
   * @returns The installed user, or `null` when only the token was installed.
   * @throws {InvalidAuthResponseError} When `token` is not a non-empty string.
   */
  setSession: (session: TempestSessionInput<TUser>) => Promise<TUser | null>;
  getToken: () => string | null;
  /**
   * Key of the session installed now, or `null` when signed out. A new key is
   * minted for every session (`login()`, `setSession()`, the session restored
   * at launch) and kept across token rotations, so it identifies "this
   * sign-in", not "this token". Pass the preset itself to `withSession`, or
   * use the key to scope caches and uploads to one session.
   *
   * Native divergence: the web SDK persists the key (its session lineage) so
   * every tab and reload agree on it; a native app has a single process, so
   * the key lives in memory and a relaunch mints another.
   */
  sessionKey: () => string | null;
  isSessionKnown: () => boolean;
}

/** What {@link TempestAuth.setSession} installs. */
export interface TempestSessionInput<TUser> {
  /** The access token. */
  token: string;
  /** The refresh token, when the flow issued one. */
  refreshToken?: string;
  /** The user; omitted, it is loaded from `mePath` when one is configured. */
  user?: TUser | null;
}

const REFRESH_KEY_SUFFIX = ':refresh-token';

/**
 * Mints a session key. It only has to tell two sign-ins of this process
 * apart, never to resist guessing, so a timestamp plus `Math.random` is
 * enough (same fallback as the web SDK's `newLineage`).
 *
 * @returns A fresh key.
 */
function newSessionKey(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Validates and extracts tokens from an unknown backend response.
 *
 * Rejects missing or non-string/empty `access_token` with
 * {@link InvalidAuthResponseError} so callers never install `undefined` as a
 * session token.
 */
export function defaultParseTokens(data: unknown): { token: string; refreshToken?: string } {
  if (typeof data !== 'object' || data === null) {
    throw new InvalidAuthResponseError('Auth response must be an object with a non-empty access_token.');
  }
  const record = data as Record<string, unknown>;
  if (typeof record.access_token !== 'string' || record.access_token.trim().length === 0) {
    throw new InvalidAuthResponseError('Auth response is missing a valid non-empty access_token string.');
  }
  const refreshToken =
    typeof record.refresh_token === 'string' && record.refresh_token.trim().length > 0
      ? record.refresh_token
      : undefined;
  return { token: record.access_token, refreshToken };
}

/**
 * Turn-key auth preset wiring `createAuthStore` + `createApiClient` +
 * `createSecureStorage` to the Tempest FastAPI auth contract.
 *
 * Platform divergence: the web SDK supports cookie mode (`withCredentials`) and
 * `localStorage`/`sessionStorage`; React Native has no browser cookie jar, so
 * tokens persist in `expo-secure-store` (Keychain/Keystore) by default.
 *
 * Includes fixes for `tempest-react-sdk#913` (logout awaits any in-flight
 * refresh before revoking so a rotated token cannot survive) and `#914`
 * (`defaultParseTokens` validates `access_token`, and `parseUser` runs before
 * committing the new session so malformed responses never leave a
 * half-installed `{ token, user: null }` state).
 */
export function createTempestAuth<TUser, TCredentials = { email: string; password: string }>(
  options: CreateTempestAuthOptions<TUser>,
): TempestAuth<TUser, TCredentials> {
  const {
    baseURL,
    prefix,
    loginPath = '/api/auth/login',
    refreshPath = '/api/auth/refresh',
    logoutPath,
    onLogoutError,
    mePath,
    storeName = 'tempest-auth',
    storage = createSecureStorage(),
    fetcher,
    parseTokens = defaultParseTokens,
    parseUser,
    refreshBody = (rt) => (rt ? { refresh_token: rt } : undefined),
    onSessionEnd,
  } = options;

  const refreshKey = `${storeName}${REFRESH_KEY_SUFFIX}`;
  const useAuthStore = createAuthStore<TUser>({ name: storeName, storage });
  const state = (): AuthState<TUser> => useAuthStore.getState();
  const getToken = (): string | null => state().token;

  let sessionEpoch = 0;
  let memoryRefreshToken: string | null = null;
  let inFlightRefresh: Promise<string> | null = null;
  let inFlightRestore: Promise<TUser | null> | null = null;
  let pendingSignIn = false;

  const readRefreshToken = async (): Promise<string | null> => {
    if (memoryRefreshToken) return memoryRefreshToken;
    if (!storage) return null;
    try {
      const stored = await storage.getItem(refreshKey);
      if (stored) memoryRefreshToken = stored;
      return stored;
    } catch {
      return null;
    }
  };

  const writeRefreshToken = async (token: string | undefined): Promise<void> => {
    if (!token) return;
    memoryRefreshToken = token;
    if (!storage) return;
    try {
      await storage.setItem(refreshKey, token);
    } catch {
      return;
    }
  };

  const clearRefreshToken = async (): Promise<void> => {
    memoryRefreshToken = null;
    if (!storage) return;
    try {
      await storage.removeItem(refreshKey);
    } catch {
      return;
    }
  };

  const clearLocalSession = async (reason: TempestSessionEnd): Promise<void> => {
    sessionEpoch += 1;
    state().logout();
    await clearRefreshToken();
    onSessionEnd?.(reason);
  };

  const shouldClearOnRefreshError = (error: unknown): boolean => {
    if (error instanceof InvalidAuthResponseError) return true;
    if (error instanceof TempestApiError) {
      return error.status === 401 || error.status === 403;
    }
    return false;
  };

  /**
   * Whether a refresh failure means the auth server never gave a usable
   * answer, so the session may still be valid: a network error (`TypeError`
   * or an error flagged `isNetworkError`), a timeout or abort
   * (`TimeoutError`/`AbortError`, or the status-`0` {@link TempestApiError}
   * the client raises on timeout), `408`, `429` or any `5xx`. Anything else —
   * a `4xx` such as `400`/`404`/`422`, an {@link InvalidAuthResponseError}, an
   * unexpected error — is a definitive rejection.
   *
   * @param error - What the refresh rejected with.
   * @returns `true` when the session should survive the failure.
   */
  const isTransientRefreshError = (error: unknown): boolean => {
    if (error instanceof InvalidAuthResponseError) return false;
    if (error instanceof TempestApiError) {
      const { status } = error;
      return status === 0 || status === 408 || status === 429 || status >= 500;
    }
    if (error instanceof TypeError) return true;
    if (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) {
      return true;
    }
    return (error as { isNetworkError?: boolean } | null)?.isNetworkError === true;
  };

  const redeemRefresh = async (commitToken: boolean): Promise<{ token: string; refreshToken?: string }> => {
    const expectedEpoch = sessionEpoch;
    const currentRefresh = await readRefreshToken();
    if (expectedEpoch !== sessionEpoch) {
      throw new SessionSupersededError();
    }
    if (!currentRefresh) {
      await clearLocalSession('refresh-failed');
      throw new InvalidAuthResponseError('No refresh token available.');
    }
    const raw = await api.post<unknown>(refreshPath, {
      body: refreshBody(currentRefresh),
      skipAuth: true,
    });
    if (expectedEpoch !== sessionEpoch) {
      throw new SessionSupersededError();
    }
    const parsed = parseTokens(raw);
    if (!parsed.token || typeof parsed.token !== 'string') {
      throw new InvalidAuthResponseError('Refresh response is missing a valid access_token.');
    }
    if (commitToken) {
      await writeRefreshToken(parsed.refreshToken);
      if (expectedEpoch !== sessionEpoch) {
        throw new SessionSupersededError();
      }
      state().setToken(parsed.token);
    }
    return parsed;
  };

  const performRefresh = async (): Promise<string> => {
    if (inFlightRefresh) return inFlightRefresh;
    const expectedEpoch = sessionEpoch;

    const run = (async (): Promise<string> => {
      const parsed = await redeemRefresh(true);
      return parsed.token;
    })();

    inFlightRefresh = run;
    try {
      return await run;
    } catch (error) {
      if (
        expectedEpoch === sessionEpoch &&
        !(error instanceof SessionSupersededError) &&
        !isTransientRefreshError(error)
      ) {
        await clearLocalSession('refresh-failed');
      }
      throw error;
    } finally {
      if (inFlightRefresh === run) {
        inFlightRefresh = null;
      }
    }
  };

  /**
   * The session epoch and request token whose last refresh attempt failed
   * transiently (see {@link isTransientRefreshError}), or `null`.
   * `createApiClient` calls `onUnauthorized` whenever the refresh after a
   * `401` rejects, whatever the cause; reading this marker there keeps the
   * session when the refresh never got a usable answer from the auth server,
   * so only a definitive refresh rejection ends it, and the request surfaces
   * its original `401`. A later successful refresh clears the marker (#93).
   *
   * The token tells the two `onUnauthorized` paths apart: after a failed
   * refresh the context carries the token the failed refresh started from,
   * while a replay that got `401` carries the fresh token an earlier refresh
   * installed. So a legit `401` on a replay still ends the session even when
   * a concurrent refresh (started from an older token) failed transiently in
   * the same epoch.
   */
  let transientRefresh: { epoch: number; token: string | null } | null = null;

  /**
   * The client's `refresh` hook: runs {@link performRefresh} and records a
   * transient failure in {@link transientRefresh} before rethrowing it.
   *
   * @param context - Credentials of the request whose `401` triggered the
   *   refresh.
   */
  const refreshForClient = async (context: RequestAuthContext): Promise<void> => {
    const expectedEpoch = sessionEpoch;
    try {
      await performRefresh();
      transientRefresh = null;
    } catch (error) {
      if (
        expectedEpoch === sessionEpoch &&
        !(error instanceof SessionSupersededError) &&
        isTransientRefreshError(error)
      ) {
        transientRefresh = { epoch: sessionEpoch, token: context.token };
      }
      throw error;
    }
  };

  const api = createApiClient({
    baseURL,
    prefix,
    fetcher,
    getToken,
    getSessionEpoch: () => sessionEpoch,
    refresh: refreshForClient,
    onUnauthorized: (_response, context) => {
      if (
        transientRefresh !== null &&
        context.epoch === transientRefresh.epoch &&
        context.token === transientRefresh.token
      ) {
        return;
      }
      if (getToken() !== null) {
        void clearLocalSession('unauthorized');
      }
    },
  });

  const fetchUser = async (token: string, rawLogin: unknown): Promise<TUser | null> => {
    if (!mePath) {
      return parseUser ? parseUser(rawLogin) : null;
    }
    const rawMe = await api.get<unknown>(mePath, {
      headers: { Authorization: `Bearer ${token}` },
      skipAuth: true,
    });
    return parseUser ? parseUser(rawMe) : (rawMe as TUser);
  };

  const login = async (credentials: TCredentials): Promise<TUser | null> => {
    pendingSignIn = true;
    const expectedEpoch = sessionEpoch;
    try {
      const raw = await api.post<unknown>(loginPath, {
        body: credentials,
        skipAuth: true,
      });
      if (expectedEpoch !== sessionEpoch) {
        throw new SessionSupersededError();
      }
      const parsed = parseTokens(raw);
      if (!parsed.token || typeof parsed.token !== 'string') {
        throw new InvalidAuthResponseError('Login response is missing a valid access_token.');
      }
      const user = await fetchUser(parsed.token, raw);
      if (expectedEpoch !== sessionEpoch) {
        throw new SessionSupersededError();
      }

      sessionEpoch += 1;
      const commitEpoch = sessionEpoch;
      if (parsed.refreshToken) {
        await writeRefreshToken(parsed.refreshToken);
      } else {
        await clearRefreshToken();
      }
      if (commitEpoch !== sessionEpoch) {
        throw new SessionSupersededError();
      }
      if (user !== null) {
        state().setSession({ user, token: parsed.token });
      } else {
        state().setToken(parsed.token);
      }
      return user;
    } finally {
      pendingSignIn = false;
    }
  };

  const logout = async (): Promise<void> => {
    while (inFlightRefresh || inFlightRestore) {
      await Promise.all([
        inFlightRefresh?.catch(() => undefined),
        inFlightRestore?.catch(() => undefined),
      ]);
    }
    const tokenToRevoke = await readRefreshToken();
    await clearLocalSession('logout');

    if (logoutPath) {
      try {
        await api.post(logoutPath, {
          body: refreshBody(tokenToRevoke),
          skipAuth: true,
        });
      } catch (error) {
        onLogoutError?.(error);
      }
    }
  };

  const restore = async (): Promise<TUser | null> => {
    if (inFlightRestore) return inFlightRestore;
    const expectedEpoch = sessionEpoch;

    const run = (async (): Promise<TUser | null> => {
      const storedRefresh = await readRefreshToken();
      if (!storedRefresh || expectedEpoch !== sessionEpoch) return null;

      let token: string;
      try {
        token = await performRefresh();
      } catch {
        return null;
      }
      if (!mePath || expectedEpoch !== sessionEpoch) return null;

      try {
        const user = await fetchUser(token, null);
        if (expectedEpoch !== sessionEpoch) return null;
        if (user !== null) {
          state().setSession({ user, token });
        }
        return user;
      } catch (error) {
        if (expectedEpoch === sessionEpoch && shouldClearOnRefreshError(error)) {
          await clearLocalSession('refresh-failed');
        }
        return null;
      }
    })();

    inFlightRestore = run;
    try {
      return await run;
    } finally {
      if (inFlightRestore === run) {
        inFlightRestore = null;
      }
    }
  };

  const setSession = async (session: TempestSessionInput<TUser>): Promise<TUser | null> => {
    const { token, refreshToken, user: givenUser } = session;
    if (typeof token !== 'string' || token.trim().length === 0) {
      throw new InvalidAuthResponseError('setSession needs a non-empty access token string.');
    }
    pendingSignIn = true;
    const expectedEpoch = sessionEpoch;
    try {
      const user =
        givenUser !== undefined ? givenUser : mePath ? await fetchUser(token, null) : null;
      if (expectedEpoch !== sessionEpoch) {
        throw new SessionSupersededError();
      }
      sessionEpoch += 1;
      const commitEpoch = sessionEpoch;
      if (refreshToken) {
        await writeRefreshToken(refreshToken);
      } else {
        await clearRefreshToken();
      }
      if (commitEpoch !== sessionEpoch) {
        throw new SessionSupersededError();
      }
      useAuthStore.setState({ user, token });
      return user;
    } finally {
      pendingSignIn = false;
    }
  };

  let mintedKey: { epoch: number; key: string } | null = null;
  const sessionKey = (): string | null => {
    if (getToken() === null) return null;
    if (mintedKey?.epoch !== sessionEpoch) mintedKey = { epoch: sessionEpoch, key: newSessionKey() };
    return mintedKey.key;
  };

  const isSessionKnown = (): boolean =>
    !pendingSignIn && inFlightRefresh === null && inFlightRestore === null;

  return {
    useAuthStore,
    api,
    login,
    logout,
    refresh: performRefresh,
    restore,
    setSession,
    getToken,
    sessionKey,
    isSessionKnown,
  };
}
