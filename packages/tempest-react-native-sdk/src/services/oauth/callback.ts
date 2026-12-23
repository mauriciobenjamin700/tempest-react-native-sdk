/** Why {@link readOAuthCallbackParams} refused a callback URL. */
export type OAuthCallbackErrorReason = 'provider_error' | 'missing_state' | 'missing_code';

/**
 * A provider redirect that cannot be exchanged for a session. Thrown before any
 * request leaves the device, so a forged or truncated callback never reaches
 * the backend's exchange route.
 */
export class OAuthCallbackError extends Error {
  /** Which part of the callback was wrong. */
  readonly reason: OAuthCallbackErrorReason;
  /** The provider's `error` param (e.g. `"access_denied"`), when `reason` is `"provider_error"`. */
  readonly providerError?: string;

  /**
   * @param reason - Which part of the callback was wrong.
   * @param providerError - The provider's `error` param, when it sent one.
   */
  constructor(reason: OAuthCallbackErrorReason, providerError?: string) {
    super(
      reason === 'provider_error'
        ? `OAuth provider returned an error: ${providerError ?? 'unknown'}`
        : `OAuth callback is missing the "${reason === 'missing_state' ? 'state' : 'code'}" param`
    );
    this.name = 'OAuthCallbackError';
    this.reason = reason;
    this.providerError = providerError;
  }
}

/** The two values a provider appends to the redirect URI on success. */
export interface OAuthCallbackParams {
  /** Single-use authorization code. */
  code: string;
  /** The CSRF `state` the backend minted when the flow started, forwarded verbatim. */
  state: string;
}

/**
 * Options for {@link readOAuthCallbackParams}. Kept for API parity: on native
 * there is no address bar, so `scrubUrl` only applies on web, where it removes
 * `code` and `state` from the current URL with `history.replaceState`.
 */
export interface ReadOAuthCallbackOptions {
  /** Default: `true` when reading `window.location` on web, `false` otherwise. */
  scrubUrl?: boolean;
}

const CALLBACK_SECRETS: readonly string[] = ['code', 'state'];

/**
 * Drop `code` and `state` from the current browser URL (web only).
 */
function scrubCallbackUrl(): void {
  const location = globalThis.location;
  const history = (globalThis as { history?: History }).history;
  if (!location || !history?.replaceState) return;
  const url = new URL(location.href);
  if (!CALLBACK_SECRETS.some((key) => url.searchParams.has(key))) return;
  for (const key of CALLBACK_SECRETS) url.searchParams.delete(key);
  history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`);
}

/**
 * Turn a query string, a full redirect URL or params into `URLSearchParams`.
 *
 * @param source - `"?code=…"`, `"myapp://callback?code=…"` or params.
 * @returns The query params.
 */
function toParams(source: string | URLSearchParams | Record<string, string>): URLSearchParams {
  if (source instanceof URLSearchParams) return source;
  if (typeof source !== 'string') return new URLSearchParams(source);
  const queryStart = source.indexOf('?');
  const query = queryStart >= 0 ? source.slice(queryStart + 1) : source;
  return new URLSearchParams(query.split('#')[0]);
}

/**
 * Read `code` and `state` from a provider's redirect, refusing an incomplete
 * one — dropping the `state` is what enables a login CSRF.
 *
 * Native divergence: there is no `window.location` on Android/iOS, so pass the
 * redirect yourself — the `url` of an `expo-auth-session` result, the deep link
 * from `expo-linking`, or the `params` object of a successful
 * `AuthSessionResult`. Full URLs are accepted, not only query strings. On web
 * the default is `window.location.search`, like the web SDK.
 *
 * @param search - Query string, full redirect URL, params or a params record.
 * @param options - Whether to scrub the browser URL (web only).
 * @returns The `code` and `state`.
 * @throws {OAuthCallbackError} On a provider error or a missing `state`/`code`.
 */
export function readOAuthCallbackParams(
  search?: string | URLSearchParams | Record<string, string>,
  options: ReadOAuthCallbackOptions = {}
): OAuthCallbackParams {
  const fromLocation = search === undefined;
  const { scrubUrl = fromLocation } = options;
  const params = toParams(search ?? globalThis.location?.search ?? '');
  const error = params.get('error');
  const state = params.get('state');
  const code = params.get('code');
  if (scrubUrl) scrubCallbackUrl();
  if (error) throw new OAuthCallbackError('provider_error', error);
  if (!state) throw new OAuthCallbackError('missing_state');
  if (!code) throw new OAuthCallbackError('missing_code');
  return { code, state };
}

/**
 * The request {@link exchangeOAuthCallback} sends: the options both HTTP
 * clients of the SDK understand.
 */
export interface OAuthExchangeRequest {
  /** `code` and `state`, sent as query params. */
  params: Record<string, string>;
  /** Always `"include"`: the state cookie is half of the comparison. */
  credentials: RequestCredentials;
  /** Always `true`: the exchange is a public auth route. */
  skipAuth: boolean;
  /** Always `false`: a code redeems once. */
  retry: false;
  /** Aborts the exchange. */
  signal?: AbortSignal;
  /** Extra headers, such as a captured state cookie. */
  headers?: Record<string, string>;
}

/**
 * Any client with a `get(path, options)` that accepts
 * {@link OAuthExchangeRequest}: the `ApiClient` of `createApiClient` (and so
 * `createTempestAuth().api`) and the `HttpClient` of `createHttpClient` both
 * satisfy it.
 */
export interface OAuthExchangeClient {
  get<T>(path: string, options: OAuthExchangeRequest): Promise<T>;
}

/** Options for {@link exchangeOAuthCallback}. */
export interface ExchangeOAuthCallbackOptions {
  /** Path the backend's auth router is mounted at. Default: `"/auth"`. */
  prefix?: string;
  /** Where to read the redirect from. Required on native (see {@link readOAuthCallbackParams}). */
  search?: string | URLSearchParams | Record<string, string>;
  /** Forwarded to {@link readOAuthCallbackParams}. */
  scrubUrl?: boolean;
  /** Abort the exchange. */
  signal?: AbortSignal;
  /**
   * Native addition: extra request headers, e.g. `{ Cookie: "oauth_state=..." }`
   * to forward a state cookie the app captured itself, for flows whose cookie
   * lives outside React Native's cookie jar.
   */
  headers?: Record<string, string>;
}

/**
 * Finish a `tempest-fastapi-sdk` social login: forwards `code` **and** `state`
 * to `GET {prefix}/oauth/{provider}/callback` and returns the backend's login
 * response.
 *
 * Sent with `credentials: "include"` (the state cookie is the other half of the
 * comparison), `skipAuth` and `retry: false`, since a code redeems once.
 * Takes any {@link OAuthExchangeClient}: the `ApiClient` (as on the web,
 * including `createTempestAuth().api`) or the `HttpClient` of
 * `createHttpClient`.
 *
 * Caveat on native: the state cookie only travels when it sits in React
 * Native's own cookie jar, i.e. when the login was started through the app's
 * HTTP client (the request that answers with `Set-Cookie` and the provider
 * URL). A cookie set inside the auth browser session
 * (ASWebAuthenticationSession / Custom Tabs) lives in a separate jar and is
 * not sent, so the backend's state check fails. Start the flow from the app's
 * client, or pass the cookie yourself through `headers`.
 *
 * @param api - The HTTP client (`ApiClient` or `HttpClient`).
 * @param provider - The provider key registered on the backend (e.g. `"google"`).
 * @param options - Router prefix, the redirect to read, abort signal.
 * @returns The backend's login response.
 * @throws {OAuthCallbackError} Before any request, on an invalid redirect.
 */
export async function exchangeOAuthCallback<T>(
  api: OAuthExchangeClient,
  provider: string,
  options: ExchangeOAuthCallbackOptions = {}
): Promise<T> {
  const { prefix = '/auth', search, scrubUrl, signal, headers } = options;
  const { code, state } = readOAuthCallbackParams(search, { scrubUrl });
  const base = prefix.replace(/\/+$/, '');
  return api.get<T>(`${base}/oauth/${encodeURIComponent(provider)}/callback`, {
    params: { code, state },
    credentials: 'include',
    skipAuth: true,
    retry: false,
    signal,
    headers,
  });
}
