const ABSOLUTE_URL = /^[a-z][a-z\d+\-.]*:/i;
const URL_PARTS = /^([a-z][a-z\d+\-.]*:\/\/[^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/i;

/** Options of {@link buildApiUrl}. */
export interface BuildApiUrlOptions {
  prefix?: string;
  params?: Record<string, string | number | boolean | undefined | null>;
}

function segments(path: string): string[] {
  return path.split('/').filter(Boolean);
}

function startsWithSegments(path: string[], prefix: string[]): boolean {
  if (prefix.length === 0 || prefix.length > path.length) return false;
  return prefix.every((segment, index) => path[index] === segment);
}

function encode(value: string): string {
  return encodeURIComponent(value).replace(/%20/g, '+');
}

function splitBase(baseURL: string): { origin: string; pathname: string } {
  const absolute = ABSOLUTE_URL.test(baseURL)
    ? baseURL
    : `${(globalThis as { location?: { origin?: string } }).location?.origin ?? ''}${baseURL}`;
  const match = URL_PARTS.exec(absolute);
  if (!match) {
    throw new TypeError(
      `createApiClient: baseURL "${baseURL}" is not an absolute URL. Pass https://api.example.com on Android and iOS, where there is no page location to resolve it against.`
    );
  }
  return { origin: match[1], pathname: match[2] };
}

function withParams(url: string, params: BuildApiUrlOptions['params']): string {
  const entries = Object.entries(params ?? {}).filter(([, value]) => value != null);
  if (entries.length === 0) return url;
  const hashAt = url.indexOf('#');
  const hash = hashAt === -1 ? '' : url.slice(hashAt);
  const bare = hashAt === -1 ? url : url.slice(0, hashAt);
  const queryAt = bare.indexOf('?');
  const head = queryAt === -1 ? bare : bare.slice(0, queryAt);
  const keys = new Set(entries.map(([key]) => key));
  const kept = (queryAt === -1 ? '' : bare.slice(queryAt + 1))
    .split('&')
    .filter(
      (pair) => pair && !keys.has(decodeURIComponent(pair.split('=')[0].replace(/\+/g, ' ')))
    );
  const added = entries.map(([key, value]) => `${encode(key)}=${encode(String(value))}`);
  return `${head}?${[...kept, ...added].join('&')}${hash}`;
}

/**
 * Joins `baseURL`, an optional `prefix` and `path`, and appends `params`
 * (`null`/`undefined` skipped, an existing key replaced). Same semantics as the
 * web SDK: a path that already starts with the base path or prefix is not
 * doubled, a trailing slash is kept, and an absolute `path` is used as is.
 *
 * Divergence: implemented without `URL`, whose React Native polyfill lacks a
 * working `searchParams`. A relative `baseURL` only resolves on web, against
 * the page origin; on Android/iOS it throws a `TypeError`.
 *
 * @param baseURL - Absolute API base URL.
 * @param path - Request path or absolute URL.
 * @param options - Prefix and query params.
 * @returns The final URL.
 */
export function buildApiUrl(
  baseURL: string,
  path: string,
  options: BuildApiUrlOptions = {}
): string {
  const { prefix, params } = options;
  if (ABSOLUTE_URL.test(path)) return withParams(path, params);
  const base = splitBase(baseURL);
  const queryStart = path.indexOf('?');
  const rawPath = queryStart === -1 ? path : path.slice(0, queryStart);
  const query = queryStart === -1 ? '' : path.slice(queryStart);
  const basePath = [...segments(base.pathname), ...segments(prefix ?? '')];
  const requested = segments(rawPath);
  const joined = startsWithSegments(requested, basePath) ? requested : [...basePath, ...requested];
  const trailing = rawPath.endsWith('/') ? '/' : '';
  const pathname = joined.length > 0 ? `/${joined.join('/')}${trailing}` : '/';
  return withParams(`${base.origin}${pathname}${query}`, params);
}

/**
 * Turns an `http(s)` URL into its `ws(s)` counterpart.
 *
 * @param url - An http(s) or ws(s) URL.
 * @returns The WebSocket URL.
 */
export function toWebSocketUrl(url: string): string {
  if (!/^(https?|wss?):/i.test(url)) {
    throw new TypeError(`createApiClient: wsUrl() needs an http(s) URL, got "${url}".`);
  }
  return url.replace(/^http/i, 'ws');
}
