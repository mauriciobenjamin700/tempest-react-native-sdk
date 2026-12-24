/**
 * `tempest-react-native-sdk/auth` entry.
 */
export { AuthGuard, type AuthGuardProps } from '../services/auth/AuthGuard';
export {
  createAuthStore,
  type AuthState,
  type AuthStoreHook,
  type AuthStorePersistApi,
  type CreateAuthStoreOptions,
} from '../services/auth/create-auth-store';
export {
  createRefreshQueue,
  type CreateRefreshQueueOptions,
  type RefreshQueueContext,
} from '../services/auth/refresh-queue';
export {
  createSecureStorage,
  toSecureStoreKey,
  type SecureStorageOptions,
} from '../services/auth/secure-storage';
export { decodeJWT, isJWTExpired, type DecodedJWT } from '../services/auth/jwt';
export {
  lazyWithRetry,
  type LazyWithRetryOptions,
  type PreloadableLazy,
} from '../services/auth/lazy-with-retry';
export {
  InvalidAuthResponseError,
  createTempestAuth,
  defaultParseTokens,
  type CreateTempestAuthOptions,
  type TempestAuth,
  type TempestSessionEnd,
  type TempestSessionInput,
  type TempestTokenResponse,
} from '../services/auth/create-tempest-auth';
export {
  SessionSupersededError,
  withSession,
  type SessionScope,
} from '../services/auth/with-session';
