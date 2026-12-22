import type { ReactNode } from 'react';
import { ScrollView, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { KANBAN_MESSAGES } from '../../../../services/i18n/messages/kanban';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { type KanbanCardAction, KanbanCardView } from './Card';
import { applyKanbanMove, type KanbanCard, type KanbanColumn, type KanbanLocale, type KanbanMove, nearestOpenColumn } from './model';
import { createStyles } from './styles.module';
import { useKanbanDrag } from './useKanbanDrag';

export { applyKanbanMove };
export type { KanbanCard, KanbanColumn, KanbanLocale, KanbanMove };

/**
 * Props of {@link Kanban}. Same as the web SDK (`columns`, `onMove`,
 * `renderCard`, `emptyLabel`, `cardRoleDescription`, `label`, `disabled`).
 *
 * Platform divergences: `className` becomes `style`; `cardRoleDescription` is
 * read as each card's accessibility hint (React Native has no role
 * description); `locale` is a native addition.
 */
export type KanbanProps = {
  columns: KanbanColumn[];
  /** Called once per committed move. You own the data: apply it and pass `columns` back. */
  onMove: (move: KanbanMove) => void;
  /** Renders a card. Defaults to its `content`. */
  renderCard?: (card: KanbanCard, column: KanbanColumn) => ReactNode;
  /** Text shown in a column with no cards. Default: `tempest.kanban.empty`. */
  emptyLabel?: ReactNode;
  /** Announced per card (as its hint). Default: `tempest.kanban.card`. */
  cardRoleDescription?: string;
  /** Accessible name of the board. Default: `tempest.kanban.label`. */
  label?: string;
  /** Blocks all moving. */
  disabled?: boolean;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  style?: StyleProp<ViewStyle>;
};

/**
 * Kanban board: columns of cards, reorderable within a column and movable
 * across columns, by a long-press drag (`react-native-gesture-handler`) **or**
 * by the accessibility actions every card offers (move up/down, to the
 * previous/next column that accepts drops).
 *
 * Nothing is mutated here: `onMove` reports the intent once and the parent
 * applies it, usually with {@link applyKanbanMove}. The board scrolls
 * sideways; a locked column refuses drops but its cards can leave. Unlike the
 * web keyboard path, the actions can move a card into an empty column.
 *
 * @example
 * <Kanban columns={columns} onMove={(move) => setColumns((c) => applyKanbanMove(c, move))} />
 */
export function Kanban({
  columns,
  onMove,
  renderCard,
  emptyLabel,
  cardRoleDescription,
  label,
  disabled = false,
  locale,
  style,
}: KanbanProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(KANBAN_MESSAGES, locale);
  const dragging = useKanbanDrag(columns, onMove);

  function actionsFor(columnIndex: number, cardIndex: number): KanbanCardAction[] {
    const count = columns[columnIndex].cards.length;
    const out: KanbanCardAction[] = [];
    if (cardIndex > 0) out.push('up');
    if (cardIndex < count - 1) out.push('down');
    if (nearestOpenColumn(columns, columnIndex, -1) !== -1) out.push('previous');
    if (nearestOpenColumn(columns, columnIndex, 1) !== -1) out.push('next');
    return out;
  }

  function act(columnIndex: number, cardIndex: number, action: KanbanCardAction): void {
    const column = columns[columnIndex];
    const card = column.cards[cardIndex];
    if (action === 'up' || action === 'down') {
      const toIndex = cardIndex + (action === 'up' ? -1 : 1);
      if (toIndex < 0 || toIndex >= column.cards.length) return;
      onMove({ cardId: card.id, fromColumn: column.id, toColumn: column.id, toIndex });
      return;
    }
    const target = nearestOpenColumn(columns, columnIndex, action === 'previous' ? -1 : 1);
    if (target === -1) return;
    const destination = columns[target];
    onMove({ cardId: card.id, fromColumn: column.id, toColumn: destination.id, toIndex: Math.min(cardIndex, destination.cards.length) });
  }

  return (
    <ScrollView horizontal style={style} contentContainerStyle={styles.board} accessibilityLabel={label ?? text.t('tempest.kanban.label')} scrollEnabled={!dragging.drag}>
      {columns.map((column, columnIndex) => (
        <View
          key={column.id}
          testID={`kanban-column-${column.id}`}
          onLayout={dragging.measureColumn(columnIndex)}
          accessibilityLabel={typeof column.title === 'string' ? column.title : column.id}
          style={[
            styles.column,
            dragging.overColumn === columnIndex && !column.locked && styles.columnActive,
            column.locked && styles.columnLocked,
            dragging.drag?.columnIndex === columnIndex && styles.columnDragSource,
          ]}>
          <View style={styles.columnHeader}>
            {renderTextChildren(column.title, styles.columnTitle)}
            <Text style={styles.count}>{column.cards.length}</Text>
          </View>
          <View style={styles.cards} onLayout={dragging.measureContainer(columnIndex)} accessibilityRole={column.cards.length > 0 ? 'list' : undefined}>
            {column.cards.map((card, cardIndex) => (
              <KanbanCardView
                key={card.id}
                cardId={card.id}
                content={renderCard ? renderCard(card, column) : card.content}
                actions={actionsFor(columnIndex, cardIndex)}
                locale={locale}
                hint={cardRoleDescription ?? text.t('tempest.kanban.card')}
                disabled={disabled}
                active={dragging.drag?.cardId === card.id}
                styles={styles}
                onAction={(action) => act(columnIndex, cardIndex, action)}
                onLayout={dragging.measureCard(card.id)}
                onDragStart={(start) => dragging.start(card.id, columnIndex, cardIndex, start)}
                onDragMove={dragging.move}
                onDragEnd={dragging.end}
              />
            ))}
            {column.cards.length === 0 ? renderTextChildren(emptyLabel ?? text.t('tempest.kanban.empty'), styles.empty) : null}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
