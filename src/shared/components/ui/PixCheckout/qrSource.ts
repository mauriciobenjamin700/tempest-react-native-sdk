const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
const PNG_PREFIX = 'data:image/png;base64,';

/**
 * The QR image URI, or `null` when there is no well-formed Base64 PNG.
 *
 * The field arrives from the network, so only a valid Base64 payload becomes
 * a `data:image/png` URI; a value already carrying the prefix is accepted once.
 *
 * @param base64 - `qr_code_base64` of the charge.
 * @returns A data URI, or `null`.
 */
export function qrImageSource(base64: string | null): string | null {
  if (base64 === null) return null;
  const body = base64.startsWith(PNG_PREFIX) ? base64.slice(PNG_PREFIX.length) : base64;
  const compact = body.replace(/\s+/g, '');
  return compact.length > 0 && compact.length % 4 === 0 && BASE64.test(compact)
    ? PNG_PREFIX + compact
    : null;
}
