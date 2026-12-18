import { randomUUID } from 'expo-crypto';

const V4_TEMPLATE = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';

/**
 * Generates an `Idempotency-Key` value (UUID v4) for a write the backend must
 * not apply twice. Uses `expo-crypto` (`randomUUID`), since Hermes has no
 * `crypto.randomUUID`; when the native module is unavailable it falls back to
 * a v4-shaped id from `Math.random()`, like the web SDK fallback.
 *
 * @returns A fresh key.
 */
export function generateIdempotencyKey(): string {
  try {
    const uuid = randomUUID();
    if (typeof uuid === 'string' && uuid !== '') return uuid;
  } catch {}
  return V4_TEMPLATE.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    return (char === 'x' ? random : (random & 0x3) | 0x8).toString(16);
  });
}
