import type { DimensionValue } from 'react-native';

import { activeNavIndex } from './activeNavKey';
import type { SidebarEntry, SidebarItem } from './types';

/**
 * Converts a web width (`240`, `"240px"`, `"20%"`) into a React Native
 * dimension.
 *
 * @param value - Width in dp, `px` string or percentage.
 * @returns The number of dp for numbers and `px` strings, the string as is
 *   otherwise.
 */
export function toDimension(value: number | string): DimensionValue {
  if (typeof value === 'number') return value;
  return /px$/.test(value) ? Number.parseFloat(value) : (value as DimensionValue);
}

/**
 * Key of the item to light: `value` itself with `match="key"`, otherwise the
 * item whose `href` (or `key`) is the longest path covering `value`.
 *
 * @param entries - Sidebar entries, sections and separators included.
 * @param value - Active key or current route.
 * @param match - Matching mode.
 * @returns The active item key, or `undefined` when none matches.
 */
export function resolveActiveKey(
  entries: readonly SidebarEntry[],
  value: string | undefined,
  match: 'key' | 'route'
): string | undefined {
  if (match === 'key' || value === undefined) return value;
  const items = entries.filter(
    (entry): entry is { type?: 'item' } & SidebarItem =>
      entry.type !== 'section' && entry.type !== 'separator'
  );
  const candidates = items.map((item) => item.href ?? item.key);
  return items[activeNavIndex(value, candidates)]?.key;
}
