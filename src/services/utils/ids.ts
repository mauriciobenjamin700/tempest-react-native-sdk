import { randomUUID } from 'expo-crypto';

/**
 * Generates a collision-resistant id suitable for client-side keys.
 *
 * Divergence: Hermes does not ship `crypto.randomUUID`, so the UUID comes from
 * `expo-crypto` (`randomUUID`, cryptographically secure on Android, iOS and
 * web). If the native module is missing it falls back to a timestamp +
 * `Math.random()` id, like the web SDK fallback. When `prefix` is given, the
 * result is `${prefix}-${id}`.
 *
 * @param prefix - Optional prefix.
 * @returns The id.
 */
export function randomId(prefix?: string): string {
  let id = '';
  try {
    id = randomUUID();
  } catch {}
  if (typeof id !== 'string' || id === '') {
    id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
  return prefix ? `${prefix}-${id}` : id;
}
