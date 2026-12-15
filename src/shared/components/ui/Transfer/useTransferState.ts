import { useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

import {
  applyMove,
  fillTemplate,
  filterItems,
  movableIds,
  splitSides,
  type TransferItem,
  type TransferSide,
  type TransferStrings,
} from './transferState';

/** Inputs of {@link useTransferState}. */
export type TransferStateOptions = {
  items: readonly TransferItem[];
  value: readonly string[];
  onChange: (value: string[]) => void;
  searchable?: boolean;
  disabled: boolean;
  strings: TransferStrings;
};

/**
 * Checked rows, per-pane queries and the move logic of `Transfer`.
 *
 * Every control acts on what each pane shows with the filter applied, a move
 * clears the moved rows from the checked set (so the opposite button does not
 * send them straight back), and a non-empty move is announced.
 *
 * @param options - Catalogue, value, change handler and behaviour flags.
 * @returns Derived panes, checked state and actions.
 */
export function useTransferState({
  items,
  value,
  onChange,
  searchable,
  disabled,
  strings,
}: TransferStateOptions) {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [queries, setQueries] = useState<Record<TransferSide, string>>({ source: '', target: '' });
  const [announcement, setAnnouncement] = useState('');

  const sides = splitSides(items, value);
  const withSearch = searchable ?? items.length > 8;
  const visible: Record<TransferSide, TransferItem[]> = {
    source: withSearch ? filterItems(sides.source, queries.source) : sides.source,
    target: withSearch ? filterItems(sides.target, queries.target) : sides.target,
  };
  const checkedOn = (side: TransferSide): string[] =>
    movableIds(visible[side]).filter((id) => checked.has(id));

  const move = (moving: readonly string[], to: TransferSide): void => {
    if (disabled || moving.length === 0) {
      return;
    }
    const next = applyMove({ value, moving, to, items });
    const changed = to === 'target' ? next.length - value.length : value.length - next.length;
    onChange(next);
    setChecked((current) => new Set([...current].filter((id) => !moving.includes(id))));
    if (changed > 0) {
      const side = (to === 'target' ? strings.targetTitle : strings.sourceTitle).toLowerCase();
      const template = changed === 1 ? strings.moved_one : strings.moved_other;
      const message = fillTemplate(template, { count: changed, side });
      setAnnouncement(message);
      if (Platform.OS === 'ios') {
        AccessibilityInfo.announceForAccessibility(message);
      }
    }
  };

  const toggle = (id: string): void =>
    setChecked((current) => {
      const next = new Set(current);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });

  const toggleAll = (ids: readonly string[], allChecked: boolean): void =>
    setChecked((current) => {
      const next = new Set(current);
      ids.forEach((id) => (allChecked ? next.delete(id) : next.add(id)));
      return next;
    });

  const setQuery = (side: TransferSide, query: string): void =>
    setQueries((current) => ({ ...current, [side]: query }));

  return {
    sides,
    visible,
    withSearch,
    checked,
    queries,
    announcement,
    checkedOn,
    move,
    toggle,
    toggleAll,
    setQuery,
  };
}
