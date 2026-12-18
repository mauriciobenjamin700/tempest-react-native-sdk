import { useRef, useState } from 'react';
import type { LayoutChangeEvent, LayoutRectangle } from 'react-native';

import {
  type KanbanColumn,
  type KanbanColumnLayout,
  kanbanDropTarget,
  type KanbanMove,
} from './model';

type Drag = {
  cardId: string;
  columnIndex: number;
  cardIndex: number;
  start: { x: number; y: number };
  dx: number;
  dy: number;
};

type Measures = {
  columns: Record<number, LayoutRectangle>;
  containers: Record<number, LayoutRectangle>;
  cards: Record<string, LayoutRectangle>;
};

/**
 * Pointer drag state of a {@link Kanban} board. Layouts are collected through
 * `onLayout` (columns in board-content space, card lists in column space,
 * cards in list space) and only read from gesture callbacks, never during
 * render; the active drag is mirrored in a ref so gesture callbacks never read
 * a stale closure. Pointer updates only touch that ref: React state changes
 * when a drag starts or ends and when the column under the pointer changes,
 * so the board does not re-render on every gesture frame (the card follows
 * the finger through a core `Animated.ValueXY` updated with `setValue`, see
 * `KanbanCardView`; Reanimated is avoided so the root barrel does not load
 * the worklet runtime). A
 * release resolves through {@link kanbanDropTarget}; dropping a card back
 * where it was reports nothing.
 *
 * @param columns - Current board.
 * @param onMove - Called once per committed move.
 * @returns The active drag, the column under the pointer, and the handlers.
 */
export function useKanbanDrag(columns: KanbanColumn[], onMove: (move: KanbanMove) => void) {
  const measures = useRef<Measures>({ columns: {}, containers: {}, cards: {} });
  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [overColumn, setOverColumnState] = useState<number | null>(null);
  const overRef = useRef<number | null>(null);

  function setDrag(next: Drag | null): void {
    dragRef.current = next;
    setDragState(next);
  }

  function setOverColumn(next: number | null): void {
    if (overRef.current === next) return;
    overRef.current = next;
    setOverColumnState(next);
  }

  function pointerOf(current: Drag): { x: number; y: number } {
    const { columns: cols, containers, cards } = measures.current;
    const card = cards[current.cardId] ?? { x: 0, y: 0 };
    const column = cols[current.columnIndex] ?? { x: 0 };
    const container = containers[current.columnIndex] ?? { x: 0, y: 0 };
    return {
      x: column.x + container.x + card.x + current.start.x + current.dx,
      y: container.y + card.y + current.start.y + current.dy,
    };
  }

  function layouts(): (KanbanColumnLayout | undefined)[] {
    const { columns: cols, containers, cards } = measures.current;
    return columns.map((column, index) => {
      const rect = cols[index];
      if (!rect) return undefined;
      const offset = containers[index]?.y ?? 0;
      const cardMids: Record<string, number> = {};
      for (const card of column.cards) {
        const box = cards[card.id];
        if (box) cardMids[card.id] = offset + box.y + box.height / 2;
      }
      return { x: rect.x, width: rect.width, cardMids };
    });
  }

  return {
    drag,
    overColumn,
    measureColumn: (index: number) => (event: LayoutChangeEvent) => {
      measures.current.columns[index] = event.nativeEvent.layout;
    },
    measureContainer: (index: number) => (event: LayoutChangeEvent) => {
      measures.current.containers[index] = event.nativeEvent.layout;
    },
    measureCard: (cardId: string) => (event: LayoutChangeEvent) => {
      measures.current.cards[cardId] = event.nativeEvent.layout;
    },
    start: (cardId: string, columnIndex: number, cardIndex: number, start: { x: number; y: number }) => {
      setDrag({ cardId, columnIndex, cardIndex, start, dx: 0, dy: 0 });
      setOverColumn(columnIndex);
    },
    move: (dx: number, dy: number) => {
      const current = dragRef.current;
      if (!current) return;
      const next = { ...current, dx, dy };
      dragRef.current = next;
      setOverColumn(kanbanDropTarget(columns, layouts(), pointerOf(next), current.cardId)?.columnIndex ?? null);
    },
    end: (commit: boolean) => {
      const current = dragRef.current;
      setDrag(null);
      setOverColumn(null);
      if (!current || !commit) return;
      const target = kanbanDropTarget(columns, layouts(), pointerOf(current), current.cardId);
      if (!target) return;
      if (target.columnIndex === current.columnIndex && target.toIndex === current.cardIndex) return;
      onMove({
        cardId: current.cardId,
        fromColumn: columns[current.columnIndex].id,
        toColumn: columns[target.columnIndex].id,
        toIndex: target.toIndex,
      });
    },
  };
}
