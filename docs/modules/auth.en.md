# Auth

The `tempest-react-native-sdk/auth` module handles the user session in the app: a typed
store kept in the **Keychain/Keystore**, a router-agnostic guard, JWT helpers, refresh
deduplication and the `createTempestAuth` preset, which wires all of it to the
`tempest-fastapi-sdk` auth contract. 🔐

```tsx
import { createTempestAuth } from 'tempest-react-native-sdk/auth';
```

## Install the peers

```bash
npx expo install expo-secure-store expo-crypto
```

`expo-secure-store` keeps the token and refresh token in the Keychain (iOS) and Keystore
(Android). `expo-crypto` comes along because the preset uses the `/http` client.

!!! info "Difference from web"
    `tempest-react-sdk` keeps the session in `localStorage`/`sessionStorage` and supports
    cookie refresh (`withCredentials`). Android/iOS have no browser cookie jar and no tabs:
    the token goes to the system's secure storage, the refresh token travels in the
    request **body**, and there is no cross-tab sync and no `"switch"` reason. Passkeys (`createPasskeyClient`, `usePasskey*`) do not apply on native.

## Store — `createAuthStore<TUser>`

`createAuthStore` builds a hook holding the session state. Each app passes its own
`TUser`, so the SDK does not own the user model.

```tsx title="src/lib/auth-store.tsx"
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { createAuthStore } from 'tempest-react-native-sdk/auth';

interface User {
  id: string;
  name: string;
}

export const useAuthStore = createAuthStore<User>({ name: 'my-app-auth' });

function useAuthHydrated(): boolean {
  const [hydrated, setHydrated] = useState(useAuthStore.persist.hasHydrated());
  useEffect(() => useAuthStore.persist.onFinishHydration(() => setHydrated(true)), []);
  return hydrated;
}

export function Greeting() {
  const hydrated = useAuthHydrated();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!hydrated) return <ActivityIndicator />;
  return <Text>{isAuthenticated ? `Hello, ${user?.name}` : 'You are not signed in'}</Text>;
}

export function signIn(): void {
  useAuthStore.getState().setSession({
    user: { id: '42', name: 'Ana' },
    token: 'eyJhbGciOi...',
  });
}
```

Step by step:

- `useAuthStore()` returns the whole state; `useAuthStore(selector)` returns a slice, and
  the component only re-renders when that slice changes.
- `useAuthStore.getState()` reads and acts outside React (an interceptor, a handler).
- `setSession`, `setUser`, `setToken` and `logout` persist; `logout()` clears `user` and
  `token` and deletes the key.

| `AuthState<TUser>` field | Type | Description |
| --- | --- | --- |
| `user` | `TUser \| null` | Current user. |
| `token` | `string \| null` | Current access token. |
| `isAuthenticated` | `boolean` | `true` when there is a `token` (the user may be `null`). |
| `setSession` | `({ user, token }) => void` | Installs user and token together. |
| `setUser` | `(user: TUser \| null) => void` | Replaces only the user. |
| `setToken` | `(token: string \| null) => void` | Replaces only the token. |
| `logout` | `() => void` | Clears the local session. |

| `CreateAuthStoreOptions` option | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | `"tempest-auth"` | Storage key. |
| `storage` | `StorageAdapter \| null` | `createSecureStorage()` | Where to persist; `null` keeps it in memory only. |
| `initialUser` | `TUser \| null` | `null` | Initial user. |
| `initialToken` | `string \| null` | `null` | Initial token. |

The hook also exposes `getState`, `setState({ user?, token? })`, `subscribe(listener)` and
`persist` (`AuthStorePersistApi`):

| `persist` member | Description |
| --- | --- |
| `hasHydrated()` | `true` after the first storage read (immediately with `storage: null`). |
| `onFinishHydration(listener)` | Calls `listener` when hydration finishes — right away if it already has. Returns an unsubscribe function. |
| `rehydrate()` | Re-reads the persisted session. |

!!! warning "The session arrives after the first render"
    Secure storage is **asynchronous**. On the first render `token` is still `null`, even
    with a stored session. Hold the first screen until `persist.hasHydrated()`, as
    `useAuthHydrated` does above, or the guard sends a signed-in user to the login screen.
    A session set before hydration finishes is kept: the stored copy never overwrites it.

!!! info "Difference from web"
    On web `storage` is `"local" | "session"` and the store is Zustand. Here it is a
    `StorageAdapter` and the store is built on `useSyncExternalStore`, with the same call
    shape.

## Secure storage — `createSecureStorage`

`createSecureStorage` returns a `StorageAdapter` (`getItem`/`setItem`/`removeItem`) backed
by `expo-secure-store`. It is the default of `createAuthStore` and `createTempestAuth`;
call it yourself only to pass Keychain options, such as requiring biometrics.

```tsx
import * as SecureStore from 'expo-secure-store';
import { createAuthStore, createSecureStorage, toSecureStoreKey } from 'tempest-react-native-sdk/auth';

const biometricStorage = createSecureStorage({
  secureStoreOptions: {
    requireAuthentication: true,
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  },
});

export const useAuthStore = createAuthStore<{ id: string }>({ storage: biometricStorage });

toSecureStoreKey('tempest-auth:refresh-token');
```

| `SecureStorageOptions` option | Type | Default | Description |
| --- | --- | --- | --- |
| `secureStoreOptions` | `SecureStore.SecureStoreOptions` | — | Forwarded to every `expo-secure-store` call (Keychain service, biometrics, accessibility). |
| `fallback` | `StorageAdapter` | `createExpoStorage()` | Used on **web**, which has no secure store. |

`toSecureStoreKey(key)` replaces every character outside `A-Z a-z 0-9 . - _` with `_`,
because `expo-secure-store` only accepts those. The adapter already applies it to every
key; the function is exported so you can find the real key (for example,
`tempest-auth:refresh-token` becomes `tempest-auth_refresh-token`).

!!! warning "Web is not secure"
    On web the adapter delegates to `fallback` (AsyncStorage → `localStorage`): the same
    exposure the web SDK has. `clear()` is not supported by the secure store and is
    omitted.

## Guard — `AuthGuard`

`AuthGuard` is a router-agnostic gate: it renders `children` when `isAuthenticated` is
`true` and `fallback` otherwise. With Expo Router, the natural `fallback` is a
`<Redirect>`.

```tsx title="src/app/(app)/_layout.tsx"
import { Redirect, Slot } from 'expo-router';
import { AuthGuard } from 'tempest-react-native-sdk/auth';

import { useAuthStore } from '@/lib/auth-store';

export default function ProtectedLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <AuthGuard isAuthenticated={isAuthenticated} fallback={<Redirect href="/login" />}>
      <Slot />
    </AuthGuard>
  );
}
```

| Prop | Type | Description |
| --- | --- | --- |
| `isAuthenticated` | `boolean` | Whether the user is authenticated. |
| `children` | `ReactNode` | What to render when authenticated. |
| `fallback` | `ReactNode` | What to render otherwise (the redirect). |

!!! tip
    Combine it with hydration: don't render the guard before `persist.hasHydrated()`, or
    the redirect fires for users with a stored session.

## JWT — `decodeJWT` / `isJWTExpired`

```tsx
import { decodeJWT, isJWTExpired } from 'tempest-react-native-sdk/auth';

export function describeToken(token: string): string {
  if (isJWTExpired(token, 30)) return 'expired (or expires within 30 s)';
  const { payload } = decodeJWT(token);
  const expiresAt = new Date((payload.exp ?? 0) * 1000);
  return `user ${payload.sub ?? '?'} until ${expiresAt.toLocaleTimeString()}`;
}
```

- `decodeJWT(token)` splits `header`, `payload` and `signature` (`DecodedJWT`). It does
  **not** verify the signature — that is the backend's job. Throws `Error` when the token
  does not have three segments or the JSON is invalid.
- `isJWTExpired(token, leewaySeconds = 0)` returns `true` when `exp` is in the past,
  missing, or within the leeway. A malformed token also counts as expired (it does not
  throw).

!!! info "Difference from web"
    Claims are decoded as **UTF-8** (the web reads Latin-1 through `atob`), so accented
    names survive. No `Buffer` is needed: when the engine has no `atob`, the SDK decodes
    base64 itself.

## Code splitting — `lazyWithRetry`

`lazyWithRetry` is `React.lazy` with retries and exponential backoff, plus `preload()` to
warm the import before rendering.

```tsx
import { Suspense } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { lazyWithRetry } from 'tempest-react-native-sdk/auth';

const ReportsScreen = lazyWithRetry(() => import('./ReportsScreen'), {
  retries: 4,
  initialDelay: 250,
});

export function ReportsEntry() {
  return (
    <Suspense fallback={<ActivityIndicator />}>
      <ReportsScreen />
    </Suspense>
  );
}

export function ReportsLink({ onOpen }: { onOpen: () => void }) {
  return (
    <Pressable onPressIn={() => void ReportsScreen.preload()} onPress={onOpen}>
      <Text>Reports</Text>
    </Pressable>
  );
}
```

| `LazyWithRetryOptions` option | Type | Default | Description |
| --- | --- | --- | --- |
| `retries` | `number` | `3` | Total attempts, the first included. |
| `initialDelay` | `number` | `400` | Delay before the second attempt, in ms; doubles each time. |
| `reloadOnFinalFailure` | `boolean` | `true` | Only acts on **web** (reloads the page). Ignored on Android/iOS. |

It returns a `PreloadableLazy<T>`: the lazy component with `preload()`. A failed load is
forgotten by `preload()`, so the next `preload()` tries again.

!!! warning "After the final failure, create a new component"
    `React.lazy` caches the final rejection in its own payload: an error boundary that
    re-renders the same component rethrows without a new attempt. To retry, create a new
    `lazyWithRetry` (for example keyed by the boundary's reset count). On native, the last
    error reaches the nearest error boundary.

!!! tip
    With Metro, dynamic `import()` usually lives in the same bundle; the real gain shows
    with split bundles (web or `async-require`). Still, `preload()` in `onPressIn` hides
    the cost of evaluating the module.

## Refresh queue — `createRefreshQueue`

When several requests get a `401` at once, each wants to refresh the token.
`createRefreshQueue` makes them all share the same refresh promise.

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { createAuthStore, createRefreshQueue } from 'tempest-react-native-sdk/auth';

interface User {
  id: string;
}

const useAuthStore = createAuthStore<User>();

async function refreshTokens(): Promise<void> {
  const response = await fetch('https://api.example.com/api/auth/refresh', { method: 'POST' });
  if (!response.ok) throw new Error(`refresh failed: ${response.status}`);
  const body = (await response.json()) as { access_token: string };
  useAuthStore.getState().setToken(body.access_token);
}

const refresh = createRefreshQueue(refreshTokens, {
  getToken: () => useAuthStore.getState().token,
});

export const api = createApiClient({
  baseURL: 'https://api.example.com',
  getToken: () => useAuthStore.getState().token,
  refresh,
  onUnauthorized: () => useAuthStore.getState().logout(),
});
```

| `CreateRefreshQueueOptions` option | Type | Description |
| --- | --- | --- |
| `getToken` | `() => string \| null \| undefined` | Reads the token the refresh installs. With it, the queue skips a refresh whose work another caller already did. |

The returned function accepts an optional `RefreshQueueContext` (`{ token }`, the token the
rejected request carried). `createApiClient` passes that context itself:

- With `getToken` and context: if the request's token is no longer current, the rotation
  already happened, so the call resolves at once and the replay picks up the new token.
- With `getToken` and no context (manual call): skips while the token the last refresh
  issued is still in place.
- Without `getToken`: only collapses calls that overlap in time.

!!! warning "Sharing the promise alone is not enough"
    The `401`s of a burst don't all land in one window: stragglers arrive after the first
    refresh resolved and start another one. Pass `getToken` so five (or twenty) expired
    requests take exactly one refresh.

!!! tip
    If you use `createTempestAuth`, you don't need this: the preset already refreshes
    single-flight.

## The full preset — `createTempestAuth`

`createTempestAuth` wires `createAuthStore` + `createApiClient` + `createSecureStorage` to
the `tempest-fastapi-sdk` contract: login, refresh, restore, logout and an authenticated
HTTP client.

```tsx title="src/lib/auth.ts"
import { createTempestAuth, type TempestSessionEnd } from 'tempest-react-native-sdk/auth';

export interface User {
  id: string;
  name: string;
  email: string;
}

export const auth = createTempestAuth<User>({
  baseURL: 'https://api.example.com',
  mePath: '/api/auth/me',
  logoutPath: '/api/auth/logout',
  onSessionEnd: (reason: TempestSessionEnd) => {
    console.info('session ended:', reason);
  },
  onLogoutError: (error) => console.warn('revocation failed', error),
});

export const api = auth.api;
```

| `CreateTempestAuthOptions<TUser>` option | Type | Default | Description |
| --- | --- | --- | --- |
| `baseURL` | `string` | — | API base URL. |
| `prefix` | `string` | — | Path prefix forwarded to `createApiClient`. |
| `loginPath` | `string` | `"/api/auth/login"` | Login endpoint. |
| `refreshPath` | `string` | `"/api/auth/refresh"` | Refresh endpoint. |
| `logoutPath` | `string` | — | Server-side revocation endpoint (optional). |
| `onLogoutError` | `(error: unknown) => void` | — | Called when remote revocation fails. |
| `mePath` | `string` | — | Endpoint that loads the user after login/restore. |
| `storeName` | `string` | `"tempest-auth"` | Key prefix of the store and refresh token. |
| `storage` | `StorageAdapter \| null` | `createSecureStorage()` | Where to persist session and refresh token; `null` = memory only. |
| `fetcher` | `typeof fetch` | global `fetch` | Forwarded to `createApiClient`. |
| `parseTokens` | `(data: unknown) => { token; refreshToken? }` | `defaultParseTokens` | Extracts tokens from the response. |
| `parseUser` | `(data: unknown) => TUser` | — | Converts the `mePath` payload (or the login one, without `mePath`). |
| `refreshBody` | `(refreshToken: string \| null) => unknown` | `{ refresh_token }` | Body sent to `refreshPath` and `logoutPath`. |
| `onSessionEnd` | `(reason: TempestSessionEnd) => void` | — | Called whenever the session ends. |

The return value (`TempestAuth<TUser, TCredentials>`):

| Member | Description |
| --- | --- |
| `useAuthStore` | The `createAuthStore` hook behind the preset. |
| `api` | `ApiClient` that sends the Bearer, refreshes on `401` and ends the session when it can't. |
| `login(credentials)` | Signs in; resolves with the user (or `null`). |
| `logout()` | Ends the local session and, with `logoutPath`, revokes it on the server. |
| `refresh()` | Refreshes the access token (single-flight); resolves with the new token. |
| `restore()` | Tries to restore the session from the stored refresh token. |
| `setSession({ token, refreshToken?, user? })` | Installs tokens obtained outside `login()` (OAuth, magic link). See [`setSession()`](#a-session-from-outside-login-setsession). |
| `getToken()` | Current access token or `null`. |
| `sessionKey()` | Key of the installed session (new on every sign-in), or `null`. |
| `isSessionKnown()` | `false` while a login, refresh or restore is in flight. |

`TCredentials` defaults to `{ email: string; password: string }` and is sent to
`loginPath` as is. The expected response is `TempestTokenResponse`
(`{ access_token, refresh_token?, token_type? }`).

### Login

```tsx title="src/app/login.tsx"
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { InvalidAuthResponseError } from 'tempest-react-native-sdk/auth';
import { isApiError } from 'tempest-react-native-sdk/http';
import { Button } from 'tempest-react-native-sdk/ui';

import { auth } from '@/lib/auth';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await auth.login({ email, password });
      router.replace('/');
    } catch (cause) {
      if (cause instanceof InvalidAuthResponseError) {
        setError('The server answered without an access_token.');
      } else if (isApiError(cause) && cause.status === 401) {
        setError('Invalid email or password.');
      } else {
        setError('Could not sign in. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 12, padding: 24 }}>
      <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" placeholder="Email" />
      <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" />
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      <Button label="Sign in" onPress={() => void submit()} disabled={busy} />
    </View>
  );
}
```

`login()` runs in this order:

1. `POST loginPath` with the credentials, without a token (`skipAuth`).
2. `parseTokens` validates the response; without a valid `access_token` it throws
   `InvalidAuthResponseError`.
3. Loads the user: `GET mePath` with the new token, through `parseUser` when given;
   without `mePath`, `parseUser(loginResponse)` or `null`.
4. Only then it **commits**: stores the refresh token (or deletes the old one, when the
   response carried none) and installs `{ user, token }` in the store (or only the token,
   when the user is `null`).

If step 1, 2 or 3 fails, nothing is installed: there is no half session
(`{ token, user: null }`) because of a broken `/me`. If a `logout()` happens while the
login is in flight, the login rejects with `SessionSupersededError` and installs nothing.

### Single-flight refresh

`refresh()` (and the `api`'s automatic refresh on `401`) share **one** in-flight promise:
ten expired requests at once make a single `POST refreshPath`. The refresh:

1. Reads the refresh token (memory, then storage). With none, it ends the session with
   `"refresh-failed"` and throws `InvalidAuthResponseError`.
2. `POST refreshPath` with `refreshBody(refreshToken)`.
3. Validates with `parseTokens`, stores the rotated refresh token and installs the access
   token.

When the refresh fails, the SDK tells a **transient** failure (the auth server gave no
usable answer, so the session may still be valid) from a **definitive** one (the server
refused the refresh token):

| Error | Kind | What happens to the session |
| --- | --- | --- |
| Network (`fetch` `TypeError`, error flagged `isNetworkError`) | Transient | **Kept**. The error reaches the caller. |
| Timeout or abort (`TimeoutError`/`AbortError`, `TempestApiError` with `status: 0`) | Transient | **Kept**. |
| `408`, `429` or any `5xx` | Transient | **Kept**. |
| `400`, `401`, `403`, `404`, `422` or any other `4xx` | Definitive | Ended, `onSessionEnd("refresh-failed")`. |
| Response without `access_token` (`InvalidAuthResponseError`) | Definitive | Ended, `onSessionEnd("refresh-failed")`. |
| Any other unexpected error | Definitive | Ended, `onSessionEnd("refresh-failed")`. |
| Logout/login during the refresh | — | Nothing is installed; rejects with `SessionSupersededError`. |

The rule is the same for the `refresh()` you call, for `restore()` and for the `api`'s
automatic refresh. When a request gets a `401` and the refresh it triggers fails:

- **Transiently:** the session stays as it was and the request rejects with the original
  `401`. No `onSessionEnd`: the next `401` tries to refresh again.
- **Definitively:** the session ends with `onSessionEnd("refresh-failed")` and the request
  rejects with the original `401`.

A `401` on the **replay**, sent with the fresh token, ends the session with
`onSessionEnd("unauthorized")` — the server refused a freshly issued token. This holds even
when a concurrent refresh (started from the old token) failed transiently at the same time.

!!! tip "No signal, still signed in"
    A `401` followed by a refresh that fails for lack of signal, a `502` or a `429` signs
    nobody out: treat the request's `401` as "try again later". Only a refusal from the
    auth server (or a fresh token that is refused too) sends the user to login.

### Restore at boot — `restore()`

Android/iOS have no cookie: what brings the session back after the app closes is the
refresh token stored in the Keychain/Keystore. Call `restore()` in the root layout:

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { auth } from '@/lib/auth';

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const boot = async (): Promise<void> => {
      await new Promise<void>((resolve) => {
        auth.useAuthStore.persist.onFinishHydration(resolve);
      });
      await auth.restore();
      setReady(true);
    };
    void boot();
  }, []);

  if (!ready) return <ActivityIndicator style={{ flex: 1 }} />;
  return <Stack />;
}
```

What `restore()` does, exactly:

1. With no stored refresh token, it resolves `null` and touches nothing.
2. It refreshes through the **same** single-flight as `refresh()`, and stores the rotated
   refresh token and the access token **before** fetching the user. A request replayed
   after a `401` during the restore already sees the new token, and a rotated refresh
   token is never lost.
3. With `mePath`, it fetches the user and installs `{ user, token }`.

And the offline semantics:

| Situation | Session | `restore()` resolves |
| --- | --- | --- |
| Refresh and `mePath` answer | Restored with a fresh user | the user |
| No `mePath` | Refreshed token installed | `null` |
| Definitive refusal on the refresh (`4xx` other than `408`/`429`, or malformed response) | Ended (`"refresh-failed"`) | `null` |
| `401`/`403` or malformed response on `mePath` | Ended (`"refresh-failed"`) | `null` |
| Network, timeout, `408`, `429` or `5xx` on the refresh | **Kept** as stored | `null` |
| Network or `5xx` only on `mePath` | Rotated token stays installed; the user the store already had is kept | `null` |

!!! warning "`null` does not mean “no session”"
    `restore()` only returns the user when `mePath` is set and answered. To know whether
    there is a session, check `auth.getToken() !== null` (or
    `useAuthStore((s) => s.isAuthenticated)`). Opening the app offline does **not** sign
    anyone out.

`restore()` never rejects: every failure becomes `null`. Two concurrent calls share the
same promise.

### Logout

`logout()`:

1. Waits for any in-flight refresh or restore — so a token rotated mid-way cannot survive
   the logout.
2. Reads the refresh token, clears the store, deletes the refresh token from storage and
   calls `onSessionEnd("logout")`.
3. With `logoutPath`, `POST logoutPath` with `refreshBody(refreshToken)`. If it fails, it
   calls `onLogoutError(error)` — it does **not** reject, because the local session is
   already gone.

| `TempestSessionEnd` | When |
| --- | --- |
| `"logout"` | `logout()` was called. |
| `"refresh-failed"` | The refresh failed definitively (`4xx` other than `408`/`429`, malformed response) or there was no refresh token. |
| `"unauthorized"` | The `api` got a `401` on the replay with the fresh token, with a session installed. |

### A session from outside `login()` — `setSession()`

Tokens that did not come from `loginPath` — an OAuth callback exchange, a magic link, a
sign-up that already answers with tokens — go through `setSession`. It installs the
session the same way `login()` does: persists the refresh token (or removes the previous
one when none comes), updates the store and notifies its subscribers.

```tsx title="src/lib/sign-in-with-link.ts"
import type { TempestTokenResponse } from 'tempest-react-native-sdk/auth';

import { auth, type User } from '@/lib/auth';

export async function signInWithMagicLink(linkToken: string): Promise<User | null> {
  const tokens = await auth.api.post<TempestTokenResponse>('/api/auth/magic-link/redeem', {
    body: { token: linkToken },
    skipAuth: true,
  });
  return auth.setSession({ token: tokens.access_token, refreshToken: tokens.refresh_token });
}
```

| `TempestSessionInput<TUser>` field | Type | Description |
| --- | --- | --- |
| `token` | `string` | The access token. Empty throws `InvalidAuthResponseError`. |
| `refreshToken` | `string` | The refresh token, when the flow issued one. Without it, the previous one is removed. |
| `user` | `TUser \| null` | The user. Omitted, it comes from `mePath` (through `parseUser`, if any); without `mePath`, only the token is installed. |

- Resolves with the installed user (or `null`). If `mePath` fails, nothing is installed and
  the promise rejects.
- The new session gets a new epoch: a refresh, restore or login of the previous session
  still in flight does **not** overwrite its tokens — it rejects with
  `SessionSupersededError`.
- A `logout()` while the user loads makes `setSession` reject with
  `SessionSupersededError`, installing nothing.

### Session key — `sessionKey()`

`sessionKey()` returns a key of the installed session, or `null` when signed out. Every
session (`login()`, `setSession()`, the one restored at launch) gets a new key, kept across
token rotations: it identifies "this sign-in", not "this token". Pass `auth` itself to
[`withSession`](#binding-a-promise-to-the-session-withsession), or use the key to scope
caches and uploads to one session.

!!! info "Difference from web"
    On web the key (the session *lineage*) is persisted so tabs and reloads agree on it.
    Native has a single process: the key lives in memory, and relaunching the app mints
    another.

### Known session — `isSessionKnown()`

`isSessionKnown()` is `false` while a `login()`, `refresh()` or `restore()` is in flight,
and `true` otherwise (signed in or not). Use it to avoid writing per-account data while
the session owner is still being decided.

### Errors — `InvalidAuthResponseError` and `defaultParseTokens`

`defaultParseTokens(data)` is the default parser: it requires an object with a non-empty
string `access_token` and accepts an optional `refresh_token` (an empty string becomes
`undefined`). Anything else throws `InvalidAuthResponseError`. If your backend uses other
names, pass your own `parseTokens` and throw the same error:

```tsx
import { createTempestAuth, InvalidAuthResponseError } from 'tempest-react-native-sdk/auth';

function parseTokens(data: unknown): { token: string; refreshToken?: string } {
  const body = (data ?? {}) as { token?: unknown; refresh?: unknown };
  if (typeof body.token !== 'string' || body.token === '') {
    throw new InvalidAuthResponseError('The response has no "token".');
  }
  return {
    token: body.token,
    refreshToken: typeof body.refresh === 'string' ? body.refresh : undefined,
  };
}

export const legacyAuth = createTempestAuth<{ id: string }>({
  baseURL: 'https://legacy.example.com',
  loginPath: '/session',
  refreshPath: '/session/refresh',
  refreshBody: (refreshToken) => ({ refresh: refreshToken }),
  parseTokens,
});
```

Catch it with `instanceof InvalidAuthResponseError` (see `LoginScreen` above). HTTP errors
arrive as `TempestApiError` — test them with `isApiError(error)` from
[`/http`](http.md).

## Binding a promise to the session — `withSession`

A request from account A that answers after B signed in must not paint B's screen.
`withSession(scope, fn)` wraps `fn`: if the session key changed by the time the operation
settles, its result (or error) is discarded and the call rejects with
`SessionSupersededError`.

```tsx
import { SessionSupersededError, withSession } from 'tempest-react-native-sdk/auth';

import { auth } from '@/lib/auth';

interface Invoice {
  id: string;
  total: number;
}

export const loadInvoices = withSession(auth, () => auth.api.get<Invoice[]>('/api/invoices'));

export async function refreshInvoices(onData: (rows: Invoice[]) => void): Promise<void> {
  try {
    onData(await loadInvoices());
  } catch (error) {
    if (error instanceof SessionSupersededError) return;
    throw error;
  }
}
```

- The scope is `auth` itself: its `sessionKey()` changes on every sign-in. Without the
  preset, pass any `SessionScope` (an object with `sessionKey(): string | null`), such as
  the user id of a `createAuthStore` of your own.
- An operation started **signed out** (`sessionKey()` returns `null`) is not guarded.
- `SessionSupersededError` is an **abort**, not a failure: ignore it. `ErrorState` from
  `/ui` already renders nothing for it (matched by name).

## Recap

- `createAuthStore` keeps `{ user, token }` in the Keychain/Keystore; wait for
  `persist.hasHydrated()` before the first screen.
- `createSecureStorage` is the secure adapter; `toSecureStoreKey` shows the real key.
- `AuthGuard` picks between `children` and `fallback` — with Expo Router, a `<Redirect>`.
- `decodeJWT` does not verify the signature; `isJWTExpired` treats a bad token as expired.
- `lazyWithRetry` retries with backoff and offers `preload()`.
- `createRefreshQueue` with `getToken` turns a burst of `401`s into one refresh.
- `createTempestAuth` logs in without half sessions, refreshes single-flight, restores
  without signing out offline and logs out after waiting for the in-flight refresh.
- A refresh that fails on the network, a timeout, `408`, `429` or `5xx` keeps the session (the
  request rejects with its original `401`); only a definitive refusal or a `401` with the
  fresh token signs out.
- `setSession()` installs OAuth or magic-link tokens like `login()`, and a new session is
  never overwritten by a refresh of the previous one.
- `withSession(auth, fn)` + `SessionSupersededError` keep one account's response off
  another's screen; `sessionKey()` changes on every sign-in.

### See also

- [Data with /http and /query](../tutorial/data.md)
- [OAuth](oauth.md) and [Access control](access-control.md)
- [Platform APIs](../tutorial/platform-apis.md)
