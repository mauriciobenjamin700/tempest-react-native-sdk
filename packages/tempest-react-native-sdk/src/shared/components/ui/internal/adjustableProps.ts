import type { AccessibilityActionEvent, KeyDownEvent, ViewProps } from 'react-native';

import { nudgeValue, type SliderScale, valueForKey } from './sliderMath';

/** Input of {@link adjustableProps}. */
export type AdjustableOptions = {
  /** Accessible name of the thumb. */
  label: string;
  /** Current value of the thumb. */
  value: number;
  /** Bounds and step of the whole scale. */
  scale: SliderScale;
  /** Lowest value this thumb may take (the other thumb, on a range). */
  lower?: number;
  /** Highest value this thumb may take (the other thumb, on a range). */
  upper?: number;
  /** Human-readable value announced instead of the raw number. */
  valueText?: string;
  /** Hint read after the name and value (the field error, else its helper text). */
  hint?: string;
  /** Ignore actions and keys and drop out of the focus order. */
  disabled: boolean;
  /** Receives the next, already snapped and bounded value. */
  onAdjust: (next: number) => void;
};

const ADJUSTABLE_ACTIONS = [{ name: 'increment' }, { name: 'decrement' }] as const;

/**
 * Builds the accessibility and keyboard props of one slider thumb.
 *
 * Native: `accessibilityRole="adjustable"` with `increment`/`decrement`
 * actions, so VoiceOver swipes up/down and TalkBack volume keys move it one
 * step; the value is exposed through `aria-value*`, which React Native maps
 * to `accessibilityValue`. Web: react-native-web turns `adjustable` into
 * `role="slider"`, `focusable` into `tabIndex=0`, and `onKeyDown` implements
 * the `<input type="range">` keys (arrows, PageUp/PageDown, Home/End; see
 * `valueForKey`). Hardware keyboards on Android/iOS get the same keys.
 *
 * @param options - {@link AdjustableOptions}.
 * @returns Props to spread on the thumb `View`.
 */
export function adjustableProps({
  label,
  value,
  scale,
  lower = scale.min,
  upper = scale.max,
  valueText,
  hint,
  disabled,
  onAdjust,
}: AdjustableOptions): ViewProps {
  return {
    accessible: true,
    accessibilityRole: 'adjustable',
    accessibilityHint: hint,
    accessibilityActions: [...ADJUSTABLE_ACTIONS],
    accessibilityState: { disabled },
    'aria-label': label,
    'aria-disabled': disabled,
    'aria-valuemin': scale.min,
    'aria-valuemax': scale.max,
    'aria-valuenow': value,
    'aria-valuetext': valueText,
    focusable: !disabled,
    onAccessibilityAction: (event: AccessibilityActionEvent) => {
      if (disabled) {
        return;
      }
      if (event.nativeEvent.actionName === 'increment') {
        onAdjust(nudgeValue(value, 1, scale, lower, upper));
      } else if (event.nativeEvent.actionName === 'decrement') {
        onAdjust(nudgeValue(value, -1, scale, lower, upper));
      }
    },
    onKeyDown: (event: KeyDownEvent) => {
      const { altKey, ctrlKey, metaKey, key } = event.nativeEvent as KeyDownEvent['nativeEvent'] & {
        altKey?: boolean;
        ctrlKey?: boolean;
        metaKey?: boolean;
      };
      if (altKey || ctrlKey || metaKey) {
        return;
      }
      const next = valueForKey(key, value, scale, lower, upper);
      if (next === null) {
        return;
      }
      event.preventDefault();
      if (!disabled) {
        onAdjust(next);
      }
    },
  };
}
