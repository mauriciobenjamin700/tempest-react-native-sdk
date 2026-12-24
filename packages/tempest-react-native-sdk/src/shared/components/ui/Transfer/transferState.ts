import type { ReactNode } from 'react';

import type { TRANSFER_MESSAGES } from '../../../../services/i18n/messages/transfer';

/** One movable entry. Mirrors the web SDK `TransferItem`. */
export type TransferItem = {
  /** Stable identity. What `value`/`onChange` carry. */
  id: string;
  /** What the row shows. */
  label: ReactNode;
  /** Text the search box matches against. Falls back to `label` when it is a string. */
  searchText?: string;
  /** Row that cannot move — a mandatory permission, a locked seat. */
  disabled?: boolean;
  /** Anything the app wants back in `renderItem`. */
  data?: Record<string, unknown>;
};

/** Which pane an operation is about. */
export type TransferSide = 'source' | 'target';

/**
 * Splits the catalogue into the two panes. The selected ids are the single
 * source of truth, so the panes never drift from the catalogue; both follow
 * the order of `items`.
 *
 * @param items - The whole catalogue.
 * @param value - Ids currently on the target side.
 * @returns The source and target panes.
 */
export function splitSides(
  items: readonly TransferItem[],
  value: readonly string[]
): { source: TransferItem[]; target: TransferItem[] } {
  const selected = new Set(value);
  const source: TransferItem[] = [];
  const target: TransferItem[] = [];
  for (const item of items) {
    (selected.has(item.id) ? target : source).push(item);
  }
  return { source, target };
}

/**
 * Text a row is searched by.
 *
 * @param item - The row.
 * @returns `searchText`, else the label when it is a string, else `""`.
 */
export function searchTextOf(item: TransferItem): string {
  if (item.searchText !== undefined) {
    return item.searchText;
  }
  return typeof item.label === 'string' ? item.label : '';
}

/**
 * Lowercases and strips diacritics. Uses the combining-marks range instead
 * of `\p{Diacritic}`, which not every Hermes build supports.
 */
function fold(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/**
 * Filters a pane by a query, case- and accent-insensitively ("sao" finds
 * "São Paulo").
 *
 * @param items - Rows of the pane.
 * @param query - What the user typed.
 * @returns The matching rows (a copy when the query is blank).
 */
export function filterItems(items: readonly TransferItem[], query: string): TransferItem[] {
  const needle = fold(query);
  if (!needle) {
    return [...items];
  }
  return items.filter((item) => fold(searchTextOf(item)).includes(needle));
}

/**
 * Applies a move and returns the next value, in catalogue order. Disabled
 * rows are dropped here so no trigger can move one.
 *
 * @param params - Current `value`, the `moving` ids, the destination `to` and the catalogue `items`.
 * @returns The next target ids.
 */
export function applyMove({
  value,
  moving,
  to,
  items,
}: {
  value: readonly string[];
  moving: readonly string[];
  to: TransferSide;
  items: readonly TransferItem[];
}): string[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  const allowed = moving.filter((id) => byId.has(id) && !byId.get(id)?.disabled);
  const next = new Set(value);
  for (const id of allowed) {
    if (to === 'target') {
      next.add(id);
    } else {
      next.delete(id);
    }
  }
  return items.filter((item) => next.has(item.id)).map((item) => item.id);
}

/**
 * Ids in `items` that a checkbox set may still act on.
 *
 * @param items - Rows of a pane.
 * @returns Ids of the enabled rows.
 */
export function movableIds(items: readonly TransferItem[]): string[] {
  return items.filter((item) => !item.disabled).map((item) => item.id);
}

/** Labels the dual list needs, per locale. */
export type TransferStrings = {
  sourceTitle: string;
  targetTitle: string;
  search: string;
  toTarget: string;
  toSource: string;
  allToTarget: string;
  allToSource: string;
  empty: string;
  noMatches: string;
  selected: string;
  moved_one: string;
  moved_other: string;
};

/**
 * The dual list's labels through a lookup of the `tempest.transfer.*` keys;
 * the component feeds it `useTempestText`, so the app catalog wins over the
 * SDK table.
 *
 * @param t - Resolves one `tempest.transfer.*` key.
 * @returns The labels.
 */
export function transferStringsFrom(
  t: (key: keyof (typeof TRANSFER_MESSAGES)['pt-BR']) => string
): TransferStrings {
  return {
    sourceTitle: t('tempest.transfer.sourceTitle'),
    targetTitle: t('tempest.transfer.targetTitle'),
    search: t('tempest.transfer.search'),
    toTarget: t('tempest.transfer.toTarget'),
    toSource: t('tempest.transfer.toSource'),
    allToTarget: t('tempest.transfer.allToTarget'),
    allToSource: t('tempest.transfer.allToSource'),
    empty: t('tempest.transfer.empty'),
    noMatches: t('tempest.transfer.noMatches'),
    selected: t('tempest.transfer.selected'),
    moved_one: t('tempest.transfer.moved_one'),
    moved_other: t('tempest.transfer.moved_other'),
  };
}

/**
 * Replaces `{name}` placeholders.
 *
 * @param template - Text with placeholders.
 * @param values - Replacement per placeholder.
 * @returns The filled text.
 */
export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match
  );
}
