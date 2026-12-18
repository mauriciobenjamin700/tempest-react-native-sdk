import { isDevBuild } from '../utils/devMode';

const reported = new Set<string>();
const DETACHED_BASE = 'http://relative.invalid';

type Location = { href?: string; origin?: string };
type DocumentLike = { baseURI?: string; cookie?: string };

const pageHref = (): string | undefined => (globalThis as { location?: Location }).location?.href;
const documentBase = (): string | undefined => (globalThis as { document?: DocumentLike }).document?.baseURI;

/**
 * Origin a credential reference names, resolved against the page address on
 * web; `null` when it does not resolve.
 *
 * @param url - Absolute or relative URL.
 * @returns The origin.
 */
function originOf(url: string): string | null {
  try {
    return new URL(url, pageHref()).origin;
  } catch {
    return null;
  }
}

/**
 * Where a request to `target` goes: an origin, `"relative"` (no base to
 * resolve against, as on Android/iOS) or `"invalid"`.
 *
 * @param target - Request URL.
 * @returns The origin or the marker.
 */
function targetOriginOf(target: string): string {
  const base = documentBase() ?? pageHref();
  if (base !== undefined) {
    try {
      return new URL(target, base).origin;
    } catch {
      return 'invalid';
    }
  }
  try {
    return new URL(target).origin;
  } catch {
    try {
      new URL(target, DETACHED_BASE);
      return 'relative';
    } catch {
      return 'invalid';
    }
  }
}

/**
 * Whether a request to `target` may carry the caller's credential (bearer
 * token, CSRF header). Same contract as the web SDK: both sides are resolved
 * first, an opaque or unparsable target is refused, and `trustedOrigins` adds
 * legitimate second hosts (CDN, signed upload endpoint). On Android/iOS there
 * is no page, so a relative target is allowed (it has no origin to cross).
 *
 * @example
 * isTrustedCredentialTarget('https://api.acme.com/me', 'https://api.acme.com'); // true
 * isTrustedCredentialTarget('https://cdn.other/u/1', 'https://api.acme.com'); // false
 *
 * @param target - URL the request is about to go to.
 * @param reference - Origin the credential belongs to (the API `baseURL`).
 * @param trustedOrigins - Extra origins allowed to receive it.
 * @returns Whether the credential may be attached.
 */
export function isTrustedCredentialTarget(
  target: string,
  reference: string,
  trustedOrigins: readonly string[] = []
): boolean {
  const targetOrigin = targetOriginOf(target);
  if (targetOrigin === 'relative') return true;
  if (targetOrigin === 'invalid' || targetOrigin === 'null') return false;
  if (targetOrigin === originOf(reference)) return true;
  return trustedOrigins.some((origin) => originOf(origin) === targetOrigin);
}

/**
 * Says once per header and origin, in development, that a credential was
 * withheld, so a 401/403 from an unexpected host is explainable.
 *
 * @param target - URL whose request went out without the credential.
 * @param reference - Origin the credential is scoped to.
 * @param header - Withheld header. Default `"Authorization"`.
 */
export function reportSuppressedCredential(target: string, reference: string, header = 'Authorization'): void {
  if (!isDevBuild()) return;
  const targetOrigin = originOf(target);
  if (targetOrigin === null) return;
  const key = `${header} ${targetOrigin}`;
  if (reported.has(key)) return;
  reported.add(key);
  console.warn(
    `[tempest-react-native-sdk] ${header} was not sent to ${targetOrigin}: the credential is scoped to ${originOf(reference) ?? reference}. Add the origin to trustedOrigins if it should receive the token.`
  );
}

/**
 * Reads a cookie of the current page (react-native-web only; Android/iOS have
 * no `document.cookie`).
 *
 * @param name - Cookie name.
 * @returns The decoded value, or `null`.
 */
export function readPageCookie(name: string): string | null {
  const cookie = (globalThis as { document?: DocumentLike }).document?.cookie;
  if (typeof cookie !== 'string') return null;
  const prefix = `${name}=`;
  for (const part of cookie.split(';')) {
    const entry = part.trim();
    if (!entry.startsWith(prefix)) continue;
    const raw = entry.slice(prefix.length);
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return null;
}
