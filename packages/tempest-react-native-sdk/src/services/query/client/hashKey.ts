/** A query key: an array whose first item is usually the resource scope. */
export type QueryKey = readonly unknown[];

/**
 * Stable hash of a query key: JSON with object keys sorted, so
 * `[{ a: 1, b: 2 }]` and `[{ b: 2, a: 1 }]` hit the same cache entry. Same
 * contract as TanStack Query's `hashKey`.
 *
 * @param key - The query key.
 * @returns The hash string.
 */
export function hashKey(key: QueryKey): string {
  return JSON.stringify(key, (_, value: unknown) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return value;
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((acc, name) => {
        acc[name] = (value as Record<string, unknown>)[name];
        return acc;
      }, {});
  });
}

/**
 * Whether `key` starts with every item of `prefix` (partial matching used by
 * `invalidateQueries`, `cancelQueries` and `removeQueries`).
 *
 * @param key - A cached key.
 * @param prefix - The filter key.
 * @param exact - Require the whole key to match.
 * @returns Whether it matches.
 */
export function matchesKey(key: QueryKey, prefix: QueryKey | undefined, exact = false): boolean {
  if (!prefix) return true;
  if (exact) return hashKey(key) === hashKey(prefix);
  if (prefix.length > key.length) return false;
  return prefix.every((item, index) => hashKey([item]) === hashKey([key[index]]));
}
