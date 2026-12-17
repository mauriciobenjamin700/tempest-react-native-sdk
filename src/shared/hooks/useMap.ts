import { useCallback, useMemo, useState } from 'react';

/** Value returned by {@link useMap}. */
export interface UseMapResult<K, V> {
  map: ReadonlyMap<K, V>;
  set: (key: K, value: V) => void;
  delete: (key: K) => void;
  clear: () => void;
  get: (key: K) => V | undefined;
  has: (key: K) => boolean;
  size: number;
}

/**
 * Reactive `Map`. `set` / `delete` / `clear` re-render with a fresh `map`
 * reference; a no-op `delete` or `clear` keeps the reference.
 *
 * Same API as the web SDK's `useMap`.
 *
 * @param initial Initial entries.
 * @returns `{ map, set, delete, clear, get, has, size }`.
 */
export function useMap<K, V>(initial?: Iterable<readonly [K, V]>): UseMapResult<K, V> {
  const [map, setMap] = useState<Map<K, V>>(() => new Map(initial));

  const set = useCallback((key: K, value: V) => {
    setMap((current) => {
      const next = new Map(current);
      next.set(key, value);
      return next;
    });
  }, []);

  const remove = useCallback((key: K) => {
    setMap((current) => {
      if (!current.has(key)) return current;
      const next = new Map(current);
      next.delete(key);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setMap((current) => (current.size === 0 ? current : new Map<K, V>()));
  }, []);

  const get = useCallback((key: K) => map.get(key), [map]);
  const has = useCallback((key: K) => map.has(key), [map]);

  return useMemo<UseMapResult<K, V>>(
    () => ({ map, set, delete: remove, clear, get, has, size: map.size }),
    [map, set, remove, clear, get, has]
  );
}
