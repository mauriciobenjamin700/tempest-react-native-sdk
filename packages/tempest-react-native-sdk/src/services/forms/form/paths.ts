/**
 * Reads a dotted path (`"a.b.0"`) from a nested object.
 *
 * @param source - The object.
 * @param path - Dotted path; empty returns the source.
 * @returns The value, or `undefined` when a segment is missing.
 */
export function getPath(source: unknown, path: string): unknown {
  if (!path) return source;
  let current: unknown = source;
  for (const key of path.split('.')) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

/**
 * Returns a copy of `source` with `value` written at `path`, cloning every
 * object or array on the way so React sees new references.
 *
 * @param source - The object.
 * @param path - Dotted path.
 * @param value - Value to write.
 * @returns The updated copy.
 */
export function setPath<T>(source: T, path: string, value: unknown): T {
  const [head, ...rest] = path.split('.');
  const container = (source ?? {}) as Record<string, unknown>;
  const copy = (Array.isArray(container) ? [...container] : { ...container }) as Record<string, unknown>;
  const nextIsIndex = rest.length > 0 && /^\d+$/.test(rest[0]);
  copy[head] = rest.length === 0 ? value : setPath(copy[head] ?? (nextIsIndex ? [] : {}), rest.join('.'), value);
  return copy as T;
}

/**
 * Deep equality for plain values (objects, arrays, primitives, dates).
 *
 * @param a - First value.
 * @param b - Second value.
 * @returns Whether they hold the same data.
 */
export function isEqualValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) =>
    isEqualValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])
  );
}
