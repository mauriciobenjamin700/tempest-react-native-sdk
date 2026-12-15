/**
 * FNV-1a 32-bit offset basis. Ported from the FNV specification
 * (Fowler/Noll/Vo, `offset_basis` for 32 bits).
 */
export const FNV_OFFSET_BASIS_32 = 0x811c9dc5;

/** FNV-1a 32-bit prime. Ported from the FNV specification (`FNV_prime` for 32 bits). */
export const FNV_PRIME_32 = 0x01000193;

const SECOND_SEED = ~FNV_OFFSET_BASIS_32 >>> 0;

/**
 * Hash `text` with FNV-1a from `seed`.
 *
 * @param text - What to hash, read as UTF-16 code units.
 * @param seed - Starting value.
 * @returns The 32-bit hash as an unsigned integer.
 */
function fnv1a(text: string, seed: number): number {
  let hash = seed;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, FNV_PRIME_32);
  }
  return hash >>> 0;
}

/**
 * A 64-bit one-way fingerprint of `text`, as 16 hex characters. Not a
 * cryptographic hash: it only has to tell two signed-in identities apart on
 * one device, synchronously. Ported from the web SDK `fingerprintOwner`.
 *
 * @param text - The principal to fingerprint.
 * @returns Sixteen lowercase hex characters.
 */
export function fingerprintOwner(text: string): string {
  const first = fnv1a(text, FNV_OFFSET_BASIS_32).toString(16).padStart(8, '0');
  const second = fnv1a(text, SECOND_SEED).toString(16).padStart(8, '0');
  return `${first}${second}`;
}

/**
 * Turn a principal into the fingerprint a buffered payload is stamped with.
 *
 * Only a non-empty string or a finite number is an identity; anything else
 * (notably the `Promise` of an `async` getter) reads as nobody.
 *
 * @param source - `"p"` for a principal, `"t"` for a token.
 * @param value - The identity, or nothing when nobody is signed in.
 * @returns `"<source>:<fingerprint>"`, or `null` when `value` is no identity.
 */
export function ownerFingerprint(source: 'p' | 't', value: unknown): string | null {
  const text =
    typeof value === 'string'
      ? value
      : typeof value === 'number' && Number.isFinite(value)
        ? String(value)
        : '';
  return text ? `${source}:${fingerprintOwner(text)}` : null;
}
