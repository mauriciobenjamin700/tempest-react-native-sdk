import type { ReactNode } from 'react';

/**
 * One navigable item of a `Sidebar`. Same shape as the web SDK.
 *
 * Platform divergence: `href` is not rendered as a link (React Native has no
 * anchor and the SDK is not coupled to Expo Router). It only feeds
 * `match="route"`; navigate from `onChange`. `K` narrows `key` (e.g. to an
 * Expo Router typed route) so `onChange` hands back that type.
 */
export type SidebarItem<K extends string = string> = {
  key: K;
  label: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
  disabled?: boolean;
  href?: string;
};

/** A section heading: every item after it belongs to it, until the next section or separator. */
export type SidebarSection = { type: 'section'; key: string; label: ReactNode };

/** A plain divider. */
export type SidebarSeparator = { type: 'separator'; key: string };

/** One entry of the list. An entry with no `type` is an item. */
export type SidebarEntry<K extends string = string> =
  | ({ type?: 'item' } & SidebarItem<K>)
  | SidebarSection
  | SidebarSeparator;

type ItemBlock = { kind: 'items'; key: string; section?: SidebarSection; items: SidebarItem[] };
type SeparatorBlock = { kind: 'separator'; key: string };
export type SidebarBlock = ItemBlock | SeparatorBlock;

/**
 * Folds the flat entry list into render blocks, as the web SDK: a section
 * opens a block that swallows the following items, a separator closes it.
 *
 * @param entries - The `items` prop.
 * @returns Blocks in render order.
 */
export function toBlocks(entries: readonly SidebarEntry[]): SidebarBlock[] {
  const blocks: SidebarBlock[] = [];
  let open: ItemBlock | undefined;
  for (const entry of entries) {
    if (entry.type === 'separator') {
      blocks.push({ kind: 'separator', key: entry.key });
      open = undefined;
      continue;
    }
    if (entry.type === 'section') {
      open = { kind: 'items', key: entry.key, section: entry, items: [] };
      blocks.push(open);
      continue;
    }
    if (!open) {
      open = { kind: 'items', key: `loose-${entry.key}`, items: [] };
      blocks.push(open);
    }
    open.items.push(entry);
  }
  return blocks;
}
