import { cloneElement, type ReactElement, type ReactNode } from 'react';
import type { GestureResponderEvent, KeyDownEvent } from 'react-native';

import { textOf } from '../../../utils/renderTextChildren';

/** Props a floating component injects into its trigger element. */
export type TriggerElementProps = {
  onPress?: (event: GestureResponderEvent) => void;
  onKeyDown?: (event: KeyDownEvent) => void;
  accessibilityState?: Record<string, unknown>;
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
  'aria-haspopup'?: boolean | 'menu' | 'dialog';
  'aria-label'?: string;
  label?: ReactNode;
};

/** Accessible name of a trigger element, from `aria-label` or its `label` prop. */
export function triggerLabel(trigger: ReactElement<TriggerElementProps>): string | undefined {
  return trigger.props['aria-label'] ?? textOf(trigger.props.label);
}

/**
 * Clones a trigger element so a press toggles the floating panel, keeping
 * the trigger's own `onPress` (called first) and accessibility state.
 *
 * The native counterpart of the web SDK trigger clone, which injected
 * `onClick`: React Native presses arrive as `onPress`, and `expanded` is
 * announced through both `aria-expanded` and `accessibilityState`.
 *
 * @param trigger - A pressable element (`Button`, `Pressable`, ...).
 * @param onToggle - Called after the trigger's own `onPress`.
 * @param expanded - Whether the panel is open.
 * @param controls - `nativeID` of the panel, exposed as `aria-controls`.
 * @param popup - The kind of popup the trigger opens.
 * @param onKeyDown - Optional key handler called after the trigger's own `onKeyDown`.
 * @returns The cloned trigger.
 */
export function cloneTrigger(
  trigger: ReactElement<TriggerElementProps>,
  onToggle: () => void,
  expanded: boolean,
  controls: string,
  popup: 'menu' | 'dialog',
  onKeyDown?: (event: KeyDownEvent) => void
): ReactElement {
  const own = trigger.props;
  return cloneElement(trigger, {
    onPress: (event: GestureResponderEvent) => {
      own.onPress?.(event);
      onToggle();
    },
    ...(onKeyDown
      ? {
          onKeyDown: (event: KeyDownEvent) => {
            own.onKeyDown?.(event);
            onKeyDown(event);
          },
        }
      : {}),
    accessibilityState: { ...own.accessibilityState, expanded },
    'aria-expanded': expanded,
    'aria-controls': controls,
    'aria-haspopup': popup,
  });
}
