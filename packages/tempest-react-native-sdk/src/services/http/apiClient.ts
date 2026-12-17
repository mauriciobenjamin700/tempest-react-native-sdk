import { randomId } from '../utils/ids';
import {
  createInMemoryCsrfAdapter,
  HttpClient,
  type HttpError,
  type ResponseType,
} from '../../shared/utils/request';
import { isCrossOriginAbsolute } from '../../shared/utils/requestUrl';

import { buildApiUrl, toWebSocketUrl } from './buildUrl';
import {
  buildApiError,
  isRetriableStatus,
  SessionSupersededError,
  TempestApiError,
} from './errors';
import { retry as retryWithBackoff, type RetryOptions } from './retry';
import type { ApiClient, ApiClientConfig, RequestAuthContext, RequestOptions } from './types';

const IDEMPOTENT_METHODS: ReadonlySet<string> = new Set(['GET', 'HEAD', 'OPTIONS']);
const DEFAULT_TIMEOUT = 15_000;
const DEFAULT_UPLOAD_TIMEOUT = 300_000;
const NO_TIMEOUT = 2_147_483_647;

interface Exchange {
  response?: Response;
}

function isFormData(body: unknown): body is FormData {
  return typeof FormData !== 'undefined' && body instanceof FormData;
}

function resolveRetry(value: boolean | RetryOptions | undefined): RetryOptions | null {
  if (!value) return null;
  return value === true ? {} : value;
}

function toApiFailure(
  error: unknown,
  limit: number,
  requestId: string,
  response?: Response
): unknown {
  const httpError = error as HttpError;
  if (httpError?.isCancelledError) {
    return httpError.cause ?? Object.assign(new Error('Aborted'), { name: 'AbortError' });
  }
  if (httpError?.isTimeoutError) {
    return new TempestApiError({
      status: 0,
      detail: `A requisição excedeu ${limit}ms e foi abandonada.`,
      requestId,
    });
  }
  if (httpError?.isNetworkError) return httpError.cause ?? httpError;
  if (typeof httpError?.status !== 'number' && response && !response.ok) {
    return new TempestApiError(buildApiError(response.status, null, response.headers, requestId));
  }
  if (typeof httpError?.status === 'number') {
    const body = httpError.body !== undefined ? httpError.body : { detail: httpError.message };
    return new TempestApiError(buildApiError(httpError.status, body, httpError.headers, requestId));
  }
  return error;
}

/**
 * Creates the web SDK `ApiClient` on top of the native {@link HttpClient}, so
 * the transport (timeouts, abort handling, CSRF header capture, cross-origin
 * credential guard) is not duplicated. Same config and methods as the web SDK:
 * `post(path, { body })`, typed {@link TempestApiError} failures, opt-in
 * `retry`, `X-Request-ID`, single-flight `refresh` + one replay on 401,
 * `onUnauthorized`, `getSessionEpoch` supersession and `logger`.
 *
 * Platform divergences are listed on `ApiClientConfig` and `RequestOptions`.
 * The transport also never attaches the token to the public auth routes
 * (`/auth/login`, `/auth/refresh`, password recovery), where a 401 means bad
 * credentials.
 *
 * @param config - Client configuration.
 * @returns The API client.
 */
export function createApiClient(config: ApiClientConfig): ApiClient {
  const baseFetch: typeof fetch = config.fetcher ?? ((input, init) => fetch(input, init));
  let refreshInFlight: Promise<void> | null = null;

  const authContext = (skipAuth: boolean): RequestAuthContext => ({
    token: skipAuth ? null : (config.getToken?.() ?? null),
    epoch: config.getSessionEpoch?.() ?? null,
  });
  const epochMoved = (context: RequestAuthContext): boolean =>
    context.epoch !== null &&
    !!config.getSessionEpoch &&
    config.getSessionEpoch() !== context.epoch;

  const csrf = createInMemoryCsrfAdapter();

  const transportFor = (exchange: Exchange): HttpClient =>
    new HttpClient({
      baseURL: config.baseURL,
      csrf,
      credentials: config.withCredentials ? 'include' : 'same-origin',
      retry: { retries: 0 },
      auth: config.getToken
        ? {
            getAccessToken: () => config.getToken?.() ?? undefined,
            refreshAccessToken: () => Promise.reject(new Error('refresh runs in createApiClient')),
          }
        : undefined,
      fetcher: async (input, init) => {
        const response = await baseFetch(input, init);
        exchange.response = response.status === 401 ? response.clone() : response;
        return response;
      },
    });

  async function notifyUnauthorized(
    exchange: Exchange,
    requestId: string,
    context: RequestAuthContext
  ): Promise<void> {
    const response = exchange.response;
    if (!config.onUnauthorized || !response) return;
    try {
      await config.onUnauthorized(response, context);
    } catch (error) {
      if (error instanceof SessionSupersededError) throw error;
      config.logger?.warn('onUnauthorized threw — keeping the original response error', {
        requestId,
        error,
      });
    }
  }

  function refreshOnce(context: RequestAuthContext): Promise<void> {
    if (!config.refresh) return Promise.reject(new Error('no refresh'));
    refreshInFlight ??= config.refresh(context).finally(() => {
      refreshInFlight = null;
    });
    return refreshInFlight;
  }

  async function send<T>(
    path: string,
    options: RequestOptions,
    responseType: ResponseType,
    requestId: string,
    exchange: Exchange
  ): Promise<T> {
    const { skipAuth = false, params, body, headers, signal, timeout, credentials } = options;
    const url = buildApiUrl(config.baseURL, path, { prefix: config.prefix, params });
    const inScope = !isCrossOriginAbsolute(url, config.baseURL);
    const form = isFormData(body);
    const configured = form ? config.uploadTimeout : config.timeout;
    const limit =
      timeout !== undefined
        ? timeout
        : configured !== undefined
          ? configured
          : form
            ? DEFAULT_UPLOAD_TIMEOUT
            : DEFAULT_TIMEOUT;
    const startedAt = Date.now();
    const target = `${(options.method ?? 'GET').toUpperCase()} ${path.replace(/[?#].*$/, '')}`;
    try {
      const value = await transportFor(exchange).request<T>(url, {
        method: (options.method ?? 'GET').toUpperCase() as 'GET',
        body: body === null ? undefined : body,
        headers: {
          ...(requestId ? { 'X-Request-ID': requestId } : {}),
          ...(inScope ? config.headers : {}),
          ...headers,
        },
        signal: signal ?? undefined,
        timeoutMs: limit === null ? NO_TIMEOUT : limit,
        responseType,
        credentials,
        skipAuth,
        skipAuthRetry: true,
        retry: false,
      });
      config.logger?.debug(`${target} → ${exchange.response?.status ?? 'ok'}`, {
        requestId,
        ms: Date.now() - startedAt,
      });
      return exchange.response?.status === 204 ? (undefined as T) : value;
    } catch (error) {
      config.logger?.warn(`${target} → ${(error as HttpError)?.status ?? 'no response'}`, {
        requestId,
        ms: Date.now() - startedAt,
        error,
      });
      throw toApiFailure(error, limit ?? NO_TIMEOUT, requestId, exchange.response);
    }
  }

  async function attempt<T>(
    path: string,
    options: RequestOptions,
    responseType: ResponseType
  ): Promise<T> {
    const { skipAuth = false, skipAuthRetry = false } = options;
    const requestId = config.requestId ? config.requestId() : randomId();
    const url = buildApiUrl(config.baseURL, path, {
      prefix: config.prefix,
      params: options.params,
    });
    const inScope = !isCrossOriginAbsolute(url, config.baseURL);
    const sent = authContext(skipAuth);
    const first: Exchange = {};
    try {
      const value = await send<T>(path, options, responseType, requestId, first);
      if (sent.token !== null && epochMoved(sent)) throw new SessionSupersededError();
      return value;
    } catch (error) {
      const unauthorized = error instanceof TempestApiError && error.status === 401;
      if (!unauthorized || !inScope || skipAuth || skipAuthRetry) throw error;
      if (epochMoved(sent)) throw new SessionSupersededError();
      if (!config.refresh) {
        await notifyUnauthorized(first, requestId, sent);
        throw error;
      }
      try {
        await refreshOnce(sent);
      } catch {
        await notifyUnauthorized(first, requestId, sent);
        throw error;
      }
      const replayed = authContext(skipAuth);
      const second: Exchange = {};
      try {
        return await send<T>(path, options, responseType, requestId, second);
      } catch (replayError) {
        if (replayError instanceof TempestApiError && replayError.status === 401) {
          if (epochMoved(replayed)) throw new SessionSupersededError();
          await notifyUnauthorized(second, requestId, replayed);
        }
        throw replayError;
      }
    }
  }

  function run<T>(path: string, options: RequestOptions, responseType: ResponseType): Promise<T> {
    const { retry: perRequest, ...rest } = options;
    const retryOptions = resolveRetry(perRequest !== undefined ? perRequest : config.retry);
    if (!retryOptions) return attempt<T>(path, rest, responseType);
    const method = (rest.method ?? 'GET').toUpperCase();
    const policy =
      retryOptions.shouldRetry ??
      ((error: unknown) =>
        IDEMPOTENT_METHODS.has(method) &&
        error instanceof TempestApiError &&
        isRetriableStatus(error.status));
    return retryWithBackoff(() => attempt<T>(path, rest, responseType), {
      ...retryOptions,
      shouldRetry: (error, count) =>
        !(error instanceof SessionSupersededError) && policy(error, count),
    });
  }

  const request = <T>(path: string, options: RequestOptions = {}): Promise<T> =>
    run<T>(path, options, 'auto');

  return {
    request,
    get: (path, options) => request(path, { ...options, method: 'GET' }),
    post: (path, options) => request(path, { ...options, method: 'POST' }),
    put: (path, options) => request(path, { ...options, method: 'PUT' }),
    patch: (path, options) => request(path, { ...options, method: 'PATCH' }),
    delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
    blob: (path, options) => run<Blob>(path, { ...options }, 'blob'),
    arrayBuffer: (path, options) => run<ArrayBuffer>(path, { ...options }, 'arrayBuffer'),
    upload: (path, formData, method = 'POST', options) =>
      request(path, { ...options, method, body: formData }),
    url: (path, params) => buildApiUrl(config.baseURL, path, { prefix: config.prefix, params }),
    wsUrl: (path, params) =>
      toWebSocketUrl(buildApiUrl(config.baseURL, path, { prefix: config.prefix, params })),
  };
}
