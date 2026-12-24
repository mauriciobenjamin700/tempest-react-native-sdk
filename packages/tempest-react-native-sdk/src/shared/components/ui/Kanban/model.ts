import type { ReactNode } from 'react';

/**
 * The two languages the board shipped with before it read the catalog.
 *
 * @deprecated `Kanban`'s `locale` takes any `TempestLocale` now; use that type.
 */
export type KanbanLocale = 'pt-BR' | 'en';

/** One card on the board. */
export type KanbanCard = {
  /** Stable identifier, unique across the whole board. */
  id: string;
  /** Card body. A string renders as the card's title. */
  content: ReactNode;
};

/** One column of the board. */
export type KanbanColumn = {
  /** Stable identifier, used as the drop group. */
  id: string;
  /** Column heading. */
  title: ReactNode;
  /** Cards in display order. */
  cards: KanbanCard[];
  /** Refuses drops into this column; its cards can still be moved out. */
  locked?: boolean;
};

/** Where a card ended up. */
export type KanbanMove = {
  cardId: string;
  fromColumn: string;
  toColumn: string;
  /** Index within the destination column. */
  toIndex: number;
};

/**
 * Apply a {@link KanbanMove} to a column list, returning new arrays. Ported
 * from the web SDK unchanged.
 *
 * `toIndex` is read from the board as it looked before the move; inserting at
 * that index *after* removing the dragged card lands where the user aimed in
 * both directions.
 *
 * @param columns - Current board.
 * @param move - The move reported by `onMove`.
 * @returns A new column list, or the same reference when the move cannot apply.
 */
export function applyKanbanMove(columns: KanbanColumn[], move: KanbanMove): KanbanColumn[] {
  const fromColumn = columns.find((column) => column.id === move.fromColumn);
  const card = fromColumn?.cards.find((candidate) => candidate.id === move.cardId);
  if (!fromColumn || !card) return columns;

  return columns.map((column) => {
    if (column.id === move.fromColumn && column.id === move.toColumn) {
      const without = column.cards.filter((candidate) => candidate.id !== move.cardId);
      without.splice(move.toIndex, 0, card);
      return { ...column, cards: without };
    }
    if (column.id === move.fromColumn) {
      return { ...column, cards: column.cards.filter((c) => c.id !== move.cardId) };
    }
    if (column.id === move.toColumn) {
      const next = column.cards.slice();
      next.splice(move.toIndex, 0, card);
      return { ...column, cards: next };
    }
    return column;
  });
}

/** Measured geometry of one column, in board-content coordinates. */
export type KanbanColumnLayout = {
  x: number;
  width: number;
  /** Vertical midpoint of each card, by card id, in the same space as the pointer. */
  cardMids: Record<string, number>;
};

/** Where a pointer drop lands. */
export type KanbanDropTarget = { columnIndex: number; toIndex: number };

/**
 * Resolve a drag release into a destination: the column under the pointer,
 * and the number of cards (the dragged one excluded) whose midpoint is above
 * the pointer. Excluding the dragged card is what makes the index line up with
 * {@link applyKanbanMove}, which removes it before inserting.
 *
 * @param columns - Current board.
 * @param layouts - Measured layout per column index.
 * @param pointer - Release point in board-content coordinates.
 * @param cardId - The dragged card.
 * @returns The destination, or `null` outside every column or over a locked one.
 */
export function kanbanDropTarget(
  columns: readonly KanbanColumn[],
  layouts: readonly (KanbanColumnLayout | undefined)[],
  pointer: { x: number; y: number },
  cardId: string
): KanbanDropTarget | null {
  const columnIndex = layouts.findIndex(
    (layout) => layout !== undefined && pointer.x >= layout.x && pointer.x < layout.x + layout.width
  );
  const column = columns[columnIndex];
  const layout = layouts[columnIndex];
  if (!column || !layout || column.locked) return null;
  const toIndex = column.cards.filter(
    (card) => card.id !== cardId && (layout.cardMids[card.id] ?? Infinity) < pointer.y
  ).length;
  return { columnIndex, toIndex };
}

/**
 * The nearest column in a direction that accepts drops, for the accessible
 * "move to previous/next column" actions.
 *
 * @param columns - Current board.
 * @param from - Index of the card's column.
 * @param step - `-1` for previous, `1` for next.
 * @returns The column index, or `-1` when there is none.
 */
export function nearestOpenColumn(columns: readonly KanbanColumn[], from: number, step: -1 | 1): number {
  for (let index = from + step; index >= 0 && index < columns.length; index += step) {
    if (!columns[index].locked) return index;
  }
  return -1;
}
