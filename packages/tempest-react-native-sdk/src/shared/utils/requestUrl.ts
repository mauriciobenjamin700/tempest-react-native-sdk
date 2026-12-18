/**
 * URL and origin helpers for the HTTP client in `./request`, kept apart so the client module stays under the 1000-line file limit.
 */

import type { HttpClientConfig, RequestOptions } from "./request";

/**
 * isAbsoluteUrl indicates whether `path` is already a complete URL (http/https) instead of a relative path.
 * @param path - the string to test.
 * @returns true if `path` start with http:// or https://.
 */
export function isAbsoluteUrl(path: string): boolean {
  return /^https?:\/\//i.test(path);
}

/**
 * joinUrl joins `baseURL` and `path` with exactly one slash between them, so `"https://api/"` + `"/users"` never yields `"https://api//users"`.
 * Absolute paths are returned untouched; a missing/empty baseURL or path, or a path that starts with `?`/`#`, is concatenated as-is.
 * @param baseURL - the configured base URL, if any.
 * @param path - the request path or absolute URL.
 * @returns the joined URL, without query params.
 */
export function joinUrl(baseURL: string | undefined, path: string): string {
  if (isAbsoluteUrl(path) || !baseURL) return path;
  if (!path || path.startsWith("?") || path.startsWith("#")) {
    return `${baseURL}${path}`;
  }
  return `${baseURL.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

/**
 * buildUrl constructs a full URL by combining a base URL, a path, and optional query parameters. It handles both absolute and relative paths (joined with exactly one slash, see `joinUrl`), and appends query parameters in a URL-encoded format.
 * @param baseURL - the base URL to which the path will be appended. If the path is absolute, this parameter is ignored.
 * @param path - the path to append to the base URL. Can be absolute or relative.
 * @param params - an optional object containing query parameters to be appended to the URL. The keys and values will be URL-encoded.
 * @returns returns the constructed URL as a string.
 */
export function buildUrl(
  baseURL: string | undefined,
  path: string,
  params?: RequestOptions["params"],
): string {
  const base = joinUrl(baseURL, path);

  if (!params) return base;

  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    search.append(key, String(value));
  }
  const query = search.toString();
  if (!query) return base;

  return base.includes("?") ? `${base}&${query}` : `${base}?${query}`;
}

/**
 * isCrossOriginAbsolute indicates whether `path` is an absolute URL whose origin differs from the configured `baseURL`.
 * Used to decide whether credentials, the Authorization header and the CSRF token may travel with (or be captured from) a request — it never blocks the request itself.
 * An absolute URL without a configured baseURL is treated as external, and when the origin cannot be determined the most restrictive answer (cross-origin) is returned.
 * @param path - the request path or URL.
 * @param baseURL - o baseURL configurado no client, se houver.
 * @returns true if `path` is absolute and points to an origin different from the baseURL (or no baseURL exists).
 */
export function isCrossOriginAbsolute(
  path: string,
  baseURL: string | undefined,
): boolean {
  if (!isAbsoluteUrl(path)) return false;
  if (!baseURL) return true;
  try {
    const pathOrigin = new URL(path).origin;
    const baseOrigin = new URL(
      isAbsoluteUrl(baseURL)
        ? baseURL
        : `${typeof window !== "undefined" ? window.location.origin : "http://localhost"}${baseURL}`,
    ).origin;
    return pathOrigin !== baseOrigin;
  } catch {
    return true;
  }
}

/**
 * resolveCredentials determines the request's `credentials` value. Rule: never
 * send credentials to an absolute cross-origin destination unless explicitly
 * requested (per request or through `allowCredentialsCrossOrigin` in the config).
 * Prevents leaking session cookies to a third-party API accidentally passed as
 * an absolute URL.
 * @param config - the HttpClient configuration.
 * @param perRequest - the `credentials` value passed for this specific request, if any.
 * @param path - the request path or URL.
 * @returns the RequestCredentials value to use with fetch.
 */
export function resolveCredentials(
  config: HttpClientConfig,
  perRequest: RequestCredentials | undefined,
  path: string,
): RequestCredentials {
  if (perRequest) return perRequest;

  const crossOrigin = isCrossOriginAbsolute(path, config.baseURL);
  if (crossOrigin && !config.allowCredentialsCrossOrigin) {
    return "same-origin";
  }
  return config.credentials ?? "include";
}
