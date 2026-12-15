import type { ReactNode } from 'react';
import { type AccessibilityActionEvent, type LayoutChangeEvent, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { renderTextChildren } from '@/shared/utils';

import type { KanbanMessages } from './messages';
import type { createStyles } from './styles.module';

/** A move requested through an accessibility action. */
export type KanbanCardAction = 'up' | 'down' | 'previous' | 'next';

type CardProps = {
  cardId: string;
  content: ReactNode;
  actions: KanbanCardAction[];
  messages: KanbanMessages;
  hint: string;
  disabled: boolean;
  offset: { x: number; y: number } | null;
  styles: ReturnType<typeof createStyles>;
  onAction: (action: KanbanCardAction) => void;
  onLayout: (event: LayoutChangeEvent) => void;
  onDragStart: (start: { x: number; y: number }) => void;
  onDragMove: (dx: number, dy: number) => void;
  onDragEnd: (commit: boolean) => void;
};

/**
 * One draggable card. The pan only activates after a long press (250 ms), so
 * a plain swipe still scrolls the board and the column. The same moves are
 * offered as accessibility actions, which is how a screen reader user (and the
 * web keyboard path, through react-native-web) moves a card without a drag.
 */
export function KanbanCardView({
  content,
  actions,
  messages,
  hint,
  disabled,
  offset,
  styles,
  onAction,
  onLayout,
  onDragStart,
  onDragMove,
  onDragEnd,
  cardId,
}: CardProps) {
  const pan = usePanGesture({
    activateAfterLongPress: 250,
    enabled: !disabled,
    runOnJS: true,
    onActivate: (event) => onDragStart({ x: event.x, y: event.y }),
    onUpdate: (event) => onDragMove(event.translationX, event.translationY),
    onDeactivate: (event) => onDragEnd(!event.canceled),
  });

  return (
    <GestureDetector gesture={pan}>
      <View
        testID={`kanban-card-${cardId}`}
        onLayout={onLayout}
        accessible
        accessibilityHint={hint}
        accessibilityActions={disabled ? [] : actions.map((name) => ({ name, label: messages[name] }))}
        onAccessibilityAction={(event: AccessibilityActionEvent) => onAction(event.nativeEvent.actionName as KanbanCardAction)}
        style={[
          styles.card,
          offset && styles.cardActive,
          offset && { transform: [{ translateX: offset.x }, { translateY: offset.y }] },
        ]}>
        {renderTextChildren(content, styles.cardText)}
      </View>
    </GestureDetector>
  );
}
