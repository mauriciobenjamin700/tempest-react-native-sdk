/** A JWT split into its three parts. */
export interface DecodedJWT {
  header: Record<string, unknown>;
  payload: Record<string, unknown> & { exp?: number; iat?: number; sub?: string };
  signature: string;
}

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/**
 * Decode standard base64 into a binary string without `atob`.
 *
 * Hermes ships `atob`, but older engines and some test runtimes do not, and
 * React Native has no `Buffer` — so the decoder is implemented here.
 *
 * @param input - Padded standard base64.
 * @returns One character per decoded byte.
 */
function decodeBase64Binary(input: string): string {
  let output = '';
  let buffer = 0;
  let bits = 0;
  for (const char of input) {
    if (char === '=') break;
    const value = BASE64_ALPHABET.indexOf(char);
    if (value < 0) throw new Error('Invalid base64.');
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output += String.fromCharCode((buffer >> bits) & 0xff);
    }
  }
  return output;
}

/**
 * Turn a binary string of UTF-8 bytes into a JS string.
 *
 * @param binary - One character per byte.
 * @returns The decoded text; the binary string itself when it is not valid UTF-8.
 */
function utf8FromBinary(binary: string): string {
  try {
    let escaped = '';
    for (let index = 0; index < binary.length; index += 1) {
      escaped += `%${binary.charCodeAt(index).toString(16).padStart(2, '0')}`;
    }
    return decodeURIComponent(escaped);
  } catch {
    return binary;
  }
}

/**
 * Decode one base64url JWT segment into text.
 *
 * @param input - The segment.
 * @returns The UTF-8 text it carries.
 */
function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padding = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4));
  const binary =
    typeof globalThis.atob === 'function'
      ? globalThis.atob(padded + padding)
      : decodeBase64Binary(padded + padding);
  return utf8FromBinary(binary);
}

/**
 * Decode a JWT into header/payload/signature. Does **not** verify the
 * signature — do that server-side.
 *
 * Native note: claims are decoded as UTF-8 (the web SDK reads them as Latin-1
 * through `atob`), so accented names survive, and no `Buffer` is needed.
 *
 * @param token - The JWT.
 * @returns The decoded parts.
 * @throws If the token shape is invalid (missing parts, bad JSON).
 */
export function decodeJWT(token: string): DecodedJWT {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid JWT: must contain three segments.');
  const [headerSeg, payloadSeg, signature] = parts as [string, string, string];
  try {
    return {
      header: JSON.parse(base64UrlDecode(headerSeg)),
      payload: JSON.parse(base64UrlDecode(payloadSeg)),
      signature,
    };
  } catch {
    throw new Error('Invalid JWT: header or payload is not valid JSON.');
  }
}

/**
 * Return true when the JWT's `exp` claim is in the past (or missing).
 *
 * @param token - JWT to inspect.
 * @param leewaySeconds - Treat tokens expiring within this window as expired.
 * @returns Whether the token must be treated as expired.
 */
export function isJWTExpired(token: string, leewaySeconds = 0): boolean {
  try {
    const { payload } = decodeJWT(token);
    if (typeof payload.exp !== 'number') return true;
    const nowSeconds = Math.floor(Date.now() / 1000);
    return payload.exp <= nowSeconds + leewaySeconds;
  } catch {
    return true;
  }
}
