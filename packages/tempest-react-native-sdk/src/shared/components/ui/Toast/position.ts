import type { ViewStyle } from 'react-native';

import type { ToastPosition } from './context';

type Insets = { top: number; right: number; bottom: number; left: number };

/**
 * Places the toast stack for a {@link ToastPosition}, clear of the notch,
 * status bar and home indicator.
 *
 * @param position - Requested corner or edge.
 * @param insets - Safe-area insets.
 * @param gap - Margin from the screen edges.
 * @returns Absolute position and cross-axis alignment of the stack.
 */
export function toastStackPosition(
  position: ToastPosition,
  insets: Insets,
  gap: number
): ViewStyle {
  const [vertical, horizontal] = position.split('-') as ['top' | 'bottom', string];
  const alignItems =
    horizontal === 'left' ? 'flex-start' : horizontal === 'right' ? 'flex-end' : 'center';
  return {
    position: 'absolute',
    left: insets.left + gap,
    right: insets.right + gap,
    alignItems,
    ...(vertical === 'top' ? { top: insets.top + gap } : { bottom: insets.bottom + gap }),
  };
}
