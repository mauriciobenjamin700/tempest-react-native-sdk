import { isDevBuild } from '@/services/utils';

import { isTrustedCredentialTarget, readPageCookie, reportSuppressedCredential } from './credentialScope';

/** Cookie the CSRF token is read from by default. */
export const DEFAULT_CSRF_COOKIE_NAME = 'csrf_token';

/** Header the CSRF token is sent in by default. */
export const DEFAULT_CSRF_HEADER_NAME = 'X-CSRF-Token';

/**
 * CSRF options, same fields as the web SDK. On Android/iOS there is no
 * `document.cookie`, so `cookieName` only works on web; pass `getToken` to
 * supply the token on native (e.g. from a login response body).
 */
export interface CsrfOptions {
  cookieName?: string;
  headerName?: string;
  getToken?: () => string | null | undefined;
}

/** Input of {@link csrfHeaders}. */
export interface CsrfHeadersInput {
  method: string;
  url: string;
  /** Origin the token belongs to, normally the API `baseURL`. */
  reference: string;
  /** `undefined`/`false` turns the header off. */
  csrf: boolean | CsrfOptions | undefined;
  trustedOrigins?: readonly string[];
  /** Headers already set; a CSRF header among them is never replaced. */
  headers?: HeadersInit;
}

const SAFE_METHODS: ReadonlySet<string> = new Set(['GET', 'HEAD', 'OPTIONS', 'TRACE']);
const reportedMissing = new Set<string>();

/**
 * Warns once per source, in development, that a write went without a token.
 *
 * @param source - `"getToken"` or the cookie name.
 */
function reportMissingToken(source: string): void {
  if (!isDevBuild() || reportedMissing.has(source)) return;
  reportedMissing.add(source);
  const where = source === 'getToken' ? 'csrf.getToken() returned nothing' : `no readable "${source}" cookie`;
  console.warn(
    `[tempest-react-native-sdk] CSRF is enabled but ${where}, so the write went without the token. On Android/iOS pass csrf.getToken.`
  );
}

/**
 * The CSRF header a write should carry, or `{}`. Same rules as the web SDK:
 * only unsafe methods, never replaces a header the caller set, and only to
 * `reference` or a `trustedOrigins` entry (see `isTrustedCredentialTarget`).
 * The token comes from `getToken`, else from the cookie (web only).
 *
 * @param input - Method, URL, scope, config and current headers.
 * @returns `{ [headerName]: token }` or `{}`.
 */
export function csrfHeaders(input: CsrfHeadersInput): Record<string, string> {
  const { method, url, reference, csrf, trustedOrigins, headers } = input;
  if (!csrf || SAFE_METHODS.has(method.toUpperCase())) return {};
  const options: CsrfOptions = csrf === true ? {} : csrf;
  const headerName = options.headerName ?? DEFAULT_CSRF_HEADER_NAME;
  if (headers && new Headers(headers).has(headerName)) return {};
  if (!isTrustedCredentialTarget(url, reference, trustedOrigins)) {
    reportSuppressedCredential(url, reference, headerName);
    return {};
  }
  const cookieName = options.cookieName ?? DEFAULT_CSRF_COOKIE_NAME;
  const token = options.getToken ? options.getToken() : readPageCookie(cookieName);
  if (!token) {
    reportMissingToken(options.getToken ? 'getToken' : cookieName);
    return {};
  }
  return { [headerName]: token };
}
