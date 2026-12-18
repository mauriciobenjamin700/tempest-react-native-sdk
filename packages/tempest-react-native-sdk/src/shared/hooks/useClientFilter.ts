import { useMemo } from 'react';

import { foldText } from './foldText';

/** Custom matcher for {@link useClientFilter}. */
export type FilterPredicate<T> = (item: T, search: string) => boolean;

/**
 * Client-side list filter.
 *
 * With a list of keys it matches ignoring case and accents ("joao" finds
 * "João"). A custom predicate receives the trimmed, lowercased term. An
 * empty search returns `items` itself, keeping its identity for `FlatList`.
 *
 * Same API as the web SDK's `useClientFilter`.
 *
 * @param items Source list.
 * @param search Search string.
 * @param keysOrPredicate Keys to match against, or a custom predicate.
 * @returns The filtered list.
 */
export function useClientFilter<T extends Record<string, unknown>>(
  items: T[],
  search: string,
  keysOrPredicate: (keyof T)[] | FilterPredicate<T>
): T[] {
  return useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    if (typeof keysOrPredicate === 'function') {
      return items.filter((item) => keysOrPredicate(item, term));
    }
    const folded = foldText(term);
    return items.filter((item) =>
      keysOrPredicate.some((key) => {
        const value = item[key];
        return value != null && foldText(String(value)).includes(folded);
      })
    );
  }, [items, search, keysOrPredicate]);
}
