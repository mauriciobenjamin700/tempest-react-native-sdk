/**
 * Auth module: `createTempestAuth`, store, JWT helpers, refresh queue, secure
 * token storage, `withSession` and `lazyWithRetry`.
 *
 * Platform divergence: the web SDK's cookie mode (`withCredentials`) and
 * cross-tab Web Locks do not apply in a single native app process; tokens
 * persist in `createSecureStorage()` (Keychain / Keystore via
 * `expo-secure-store`) with explicit refresh.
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
export {
  InvalidAuthResponseError,
  createTempestAuth,
  defaultParseTokens,
  type CreateTempestAuthOptions,
  type TempestAuth,
  type TempestSessionEnd,
  type TempestSessionInput,
  type TempestTokenResponse,
} from './create-tempest-auth';
export { SessionSupersededError, withSession, type SessionScope } from './with-session';
