/**
 * Auth module: store, JWT helpers, refresh queue, secure token storage,
 * `withSession` and `lazyWithRetry`.
 *
 * Not ported yet from the web SDK's `auth` module:
 * - `createTempestAuth` / `TempestAuth` / `CreateTempestAuthOptions` /
 *   `TempestTokenResponse`: the turn-key login/refresh/logout preset. Its web
 *   core (session epochs, lineages, revocation, cross-tab Web Locks and the
 *   `storage` event) is ~2.4k lines; a native port on `createSecureStorage` is
 *   tracked as its own task. Compose `createAuthStore` + `createSecureStorage`
 *   + `createRefreshQueue` + `createHttpClient` meanwhile.
 * - `createPasskeyClient`, `usePasskeyRegistration`, `usePasskeySignIn`,
 *   `usePasskeyCapabilities` and the passkey helpers: they wrap
 *   `navigator.credentials` (WebAuthn); Android/iOS need a native passkey
 *   module (Credential Manager / ASAuthorization) that is not installed.
 *
 * @packageDocumentation
 */
export { AuthGuard, type AuthGuardProps } from './AuthGuard';
export {
  createAuthStore,
  type AuthState,
  type AuthStoreHook,
  type AuthStorePersistApi,
  type CreateAuthStoreOptions,
} from './create-auth-store';
export { decodeJWT, isJWTExpired, type DecodedJWT } from './jwt';
export {
  createRefreshQueue,
  type CreateRefreshQueueOptions,
  type RefreshQueueContext,
} from './refresh-queue';
export { createSecureStorage, toSecureStoreKey, type SecureStorageOptions } from './secure-storage';
export {
  lazyWithRetry,
  type LazyWithRetryOptions,
  type PreloadableLazy,
} from './lazy-with-retry';
export { SessionSupersededError, withSession, type SessionScope } from './with-session';
