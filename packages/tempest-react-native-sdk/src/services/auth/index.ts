/**
 * Auth module: store, JWT helpers, refresh queue, secure token storage,
 * `withSession` and `lazyWithRetry`.
 *
 * Not ported yet from the web SDK's `auth` module:
 * - `createTempestAuth` / `TempestAuth` / `CreateTempestAuthOptions` /
 *   `TempestTokenResponse`: the turn-key login/refresh/logout preset. It does
 *   apply on native, but its web core (session epochs, lineages, revocation,
 *   cross-tab Web Locks and the `storage` event) is ~2.4k lines and half of it
 *   is cross-tab coordination a single app process does not need; a native
 *   port on `createSecureStorage` is its own task. Compose `createAuthStore` +
 *   `createSecureStorage` + `createRefreshQueue` + `createHttpClient`
 *   meanwhile.
 *
 * Not applicable on native:
 * - `createPasskeyClient`, `usePasskeyRegistration`, `usePasskeySignIn`,
 *   `usePasskeyCapabilities`, `isPasskeySupported`,
 *   `isPlatformAuthenticatorAvailable`, `isConditionalMediationAvailable`,
 *   `classifyPasskeyError` / `PasskeyError`, `base64UrlToBytes` /
 *   `bytesToBase64Url`, `DEFAULT_PUB_KEY_CRED_PARAMS` and their types. They
 *   are the WebAuthn plumbing of `navigator.credentials`: converting the
 *   base64url JSON options to `ArrayBuffer`s for the DOM API and classifying
 *   `DOMException` names. Android/iOS run passkeys through Credential Manager
 *   / ASAuthorization, whose native modules take and return that JSON as is,
 *   so none of the conversion or error mapping carries over — and no such
 *   module is a dependency here.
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
