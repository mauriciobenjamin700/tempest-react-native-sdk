function bytesOf(value: ArrayBuffer | ArrayBufferView): Uint8Array {
  return value instanceof ArrayBuffer
    ? new Uint8Array(value)
    : new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
}

function hasOwn(target: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(target, key);
}

/**
 * Structural equality shared by `useDeepMemo` and `useDraftFilters`. Internal:
 * not re-exported from the hooks barrel.
 *
 * Ported from the web SDK so both platforms agree on what "equal" means:
 *
 * - Different prototypes are never equal (`new Set()` is not `{}`).
 * - `Set` compares size and membership by SameValueZero; `Map` compares keys
 *   by SameValueZero and values structurally.
 * - `Date` by instant, `RegExp` by `source` + `flags`, `ArrayBuffer` and its
 *   views byte by byte.
 * - Any other non-plain instance with no own enumerable keys is equal only to
 *   itself, since it has nothing visible to compare.
 * - Arrays compare index by index, holes included.
 * - Objects compare by key set, so `{ a: undefined }` is not `{ b: undefined }`.
 *
 * `Object.prototype.hasOwnProperty.call` is used instead of `Object.hasOwn`
 * to stay safe on older Hermes builds.
 *
 * @param a First value.
 * @param b Second value.
 * @returns Whether both values have the same shape and leaves.
 */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return false;
  }
  const prototype: unknown = Object.getPrototypeOf(a);
  if (prototype !== Object.getPrototypeOf(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let index = 0; index < a.length; index += 1) {
      if (index in a !== index in b || !deepEqual(a[index], b[index])) return false;
    }
    return true;
  }
  if (a instanceof Set && b instanceof Set) {
    if (a.size !== b.size) return false;
    for (const member of a) if (!b.has(member)) return false;
    return true;
  }
  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) return false;
    for (const [key, value] of a) {
      if (!b.has(key) || !deepEqual(value, b.get(key))) return false;
    }
    return true;
  }
  if (a instanceof Date && b instanceof Date) return Object.is(a.getTime(), b.getTime());
  if (a instanceof RegExp && b instanceof RegExp) {
    return a.source === b.source && a.flags === b.flags;
  }
  if (
    (a instanceof ArrayBuffer || ArrayBuffer.isView(a)) &&
    (b instanceof ArrayBuffer || ArrayBuffer.isView(b))
  ) {
    const aBytes = bytesOf(a);
    const bBytes = bytesOf(b);
    if (aBytes.length !== bBytes.length) return false;
    return aBytes.every((byte, index) => byte === bBytes[index]);
  }
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  if (aKeys.length === 0 && prototype !== Object.prototype && prototype !== null) {
    return false;
  }
  return aKeys.every(
    (key) =>
      hasOwn(b, key) &&
      deepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])
  );
}
