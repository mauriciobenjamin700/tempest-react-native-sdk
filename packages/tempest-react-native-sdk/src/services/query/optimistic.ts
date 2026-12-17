/**
 * Builds a `setQueryData` updater that inserts `item` into a cached list or
 * merges it over the entry with the same id.
 *
 * @param idField - Id property. Default `"id"`.
 * @returns `(current, item) => next`.
 */
export function upsertById<T>(idField: keyof T = 'id' as keyof T): (current: T[] | undefined, item: T) => T[] {
  return (current = [], item) => {
    const index = current.findIndex((entry) => entry[idField] === item[idField]);
    if (index === -1) return [...current, item];
    const next = current.slice();
    next[index] = { ...current[index], ...item };
    return next;
  };
}

/**
 * Builds a `setQueryData` updater that drops the entry whose id matches.
 *
 * @param idField - Id property. Default `"id"`.
 * @returns `(current, item) => next`.
 */
export function removeById<T, V extends Partial<Record<keyof T, unknown>> = T>(
  idField: keyof T = 'id' as keyof T
): (current: T[] | undefined, item: V) => T[] {
  return (current = [], item) => {
    const targetId = (item as Record<keyof T, unknown>)[idField];
    return current.filter((entry) => entry[idField] !== targetId);
  };
}
