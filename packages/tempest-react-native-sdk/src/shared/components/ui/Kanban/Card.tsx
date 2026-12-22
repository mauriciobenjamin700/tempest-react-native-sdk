import { type ReactNode, useState } from 'react';
import { type AccessibilityActionEvent, Animated, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { renderTextChildren } from '../../../utils/renderTextChildren';
import { KANBAN_MESSAGES } from '../../../../services/i18n/messages/kanban';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import type { createStyles } from './styles.module';

/** A move requested through an accessibility action. */
export type KanbanCardAction = 'up' | 'down' | 'previous' | 'next';

const ACTION_KEYS = {
  up: 'tempest.kanban.moveUp',
  down: 'tempest.kanban.moveDown',
  previous: 'tempest.kanban.movePrevious',
  next: 'tempest.kanban.moveNext',
} as const;

type CardProps = {
  cardId: string;
  content: ReactNode;
  actions: KanbanCardAction[];
  locale?: TempestLocale;
  hint: string;
  disabled: boolean;
  active: boolean;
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
 * The finger offset lives in an `Animated.ValueXY` updated with `setValue`,
 * so following the pointer re-renders neither this card nor the board. (The
 * core `Animated` API is used rather than Reanimated because Reanimated's
 * worklet runtime would load with the root UI barrel and break every
 * consumer that renders without it.)
 */
export function KanbanCardView({
  content,
  actions,
  locale,
  hint,
  disabled,
  active,
  styles,
  onAction,
  onLayout,
  onDragStart,
  onDragMove,
  onDragEnd,
  cardId,
}: CardProps) {
  const text = useTempestText(KANBAN_MESSAGES, locale);
  const [offset] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const pan = usePanGesture({
    activateAfterLongPress: 250,
    enabled: !disabled,
    runOnJS: true,
    onActivate: (event) => {
      offset.setValue({ x: 0, y: 0 });
      onDragStart({ x: event.x, y: event.y });
    },
    onUpdate: (event) => {
      offset.setValue({ x: event.translationX, y: event.translationY });
      onDragMove(event.translationX, event.translationY);
    },
    onDeactivate: (event) => {
      offset.setValue({ x: 0, y: 0 });
      onDragEnd(!event.canceled);
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        testID={`kanban-card-${cardId}`}
        onLayout={onLayout}
        accessible
        accessibilityHint={hint}
        accessibilityActions={disabled ? [] : actions.map((name) => ({ name, label: text.t(ACTION_KEYS[name]) }))}
        onAccessibilityAction={(event: AccessibilityActionEvent) => onAction(event.nativeEvent.actionName as KanbanCardAction)}
        style={[styles.card, active && styles.cardActive, active && { transform: offset.getTranslateTransform() }]}>
        {renderTextChildren(content, styles.cardText)}
      </Animated.View>
    </GestureDetector>
  );
}
