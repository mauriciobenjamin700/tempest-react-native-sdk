import { cloneElement, type ReactElement } from 'react';
import type { GestureResponderEvent } from 'react-native';

/** Props a floating component injects into its trigger element. */
export type TriggerElementProps = {
  onPress?: (event: GestureResponderEvent) => void;
  accessibilityState?: Record<string, unknown>;
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
  'aria-haspopup'?: boolean | 'menu' | 'dialog';
};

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
 * @returns The cloned trigger.
 */
export function cloneTrigger(
  trigger: ReactElement<TriggerElementProps>,
  onToggle: () => void,
  expanded: boolean,
  controls: string,
  popup: 'menu' | 'dialog'
): ReactElement {
  const own = trigger.props;
  return cloneElement(trigger, {
    onPress: (event: GestureResponderEvent) => {
      own.onPress?.(event);
      onToggle();
    },
    accessibilityState: { ...own.accessibilityState, expanded },
    'aria-expanded': expanded,
    'aria-controls': controls,
    'aria-haspopup': popup,
  });
}
