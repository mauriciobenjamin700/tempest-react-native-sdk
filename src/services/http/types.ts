import type { Logger } from '@/services/logger';

import type { RetryOptions } from './retry';

/** The two logger methods `createApiClient` writes to. */
export type ApiClientLogger = Pick<Logger, 'debug' | 'warn'>;

/** Credentials a request was sent with, handed to `refresh` and `onUnauthorized`. */
export interface RequestAuthContext {
  token: string | null;
  epoch: number | null;
}

/**
 * Normalized shape of every failed `createApiClient` call. `status` is `0`
 * for a timeout; `fields` carries per-field validation messages; `retryAfter`
 * is the `Retry-After` header in seconds.
 */
export interface ApiError {
  status: number;
  detail: string;
  code?: string;
  requestId?: string;
  retryAfter?: number;
  fields?: Record<string, string>;
  body?: unknown;
}

/**
 * Per-request options of the `ApiClient`. Same fields as the web SDK.
 *
 * Divergence: of the `RequestInit` fields only `method`, `headers`, `signal`
 * and `credentials` reach the native transport; `cache`, `mode`, `redirect`,
 * `integrity` and friends are browser fetch concepts and are ignored.
 */
export interface RequestOptions {
  method?: string;
  headers?: Record<string, string>;
  credentials?: RequestCredentials;
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal | null;
  skipAuth?: boolean;
  skipAuthRetry?: boolean;
  retry?: boolean | RetryOptions;
  timeout?: number | null;
}

/**
 * Configuration of `createApiClient`. Same fields as the web SDK.
 *
 * Divergences, forced by the native transport (`HttpClient`):
 * - `trustedOrigins`: the bearer token and static `headers` only travel to
 *   the `baseURL` origin; extra origins are not supported.
 * - `csrf`: the web SDK reads the token from a cookie (`document.cookie`),
 *   which does not exist on Android/iOS. The native client instead captures
 *   the `X-CSRF-Token` response header and echoes it on writes, so the option
 *   is accepted and ignored.
 */
export interface ApiClientConfig {
  baseURL: string;
  prefix?: string;
  getToken?: () => string | null | undefined;
  getSessionEpoch?: () => number;
  trustedOrigins?: readonly string[];
  requestId?: () => string;
  onUnauthorized?: (response: Response, context: RequestAuthContext) => void | Promise<void>;
  logger?: ApiClientLogger;
  refresh?: (context: RequestAuthContext) => Promise<void>;
  retry?: boolean | RetryOptions;
  timeout?: number | null;
  uploadTimeout?: number | null;
  withCredentials?: boolean;
  csrf?: boolean | Record<string, unknown>;
  headers?: Record<string, string>;
  fetcher?: typeof fetch;
}

/** Typed API client returned by `createApiClient`. Same methods as the web SDK. */
export interface ApiClient {
  request<T>(path: string, options?: RequestOptions): Promise<T>;
  get<T>(path: string, options?: RequestOptions): Promise<T>;
  post<T>(path: string, options?: RequestOptions): Promise<T>;
  put<T>(path: string, options?: RequestOptions): Promise<T>;
  patch<T>(path: string, options?: RequestOptions): Promise<T>;
  delete<T>(path: string, options?: RequestOptions): Promise<T>;
  blob(path: string, options?: RequestOptions): Promise<Blob>;
  arrayBuffer(path: string, options?: RequestOptions): Promise<ArrayBuffer>;
  upload<T>(
    path: string,
    formData: FormData,
    method?: 'POST' | 'PUT' | 'PATCH',
    options?: Omit<RequestOptions, 'body' | 'method'>
  ): Promise<T>;
  url(path: string, params?: RequestOptions['params']): string;
  wsUrl(path: string, params?: RequestOptions['params']): string;
}
