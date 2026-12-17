import { type AccessibilityProps, Platform } from 'react-native';

/** Accessibility props of a two-state button, plus the web-only `aria-pressed`. */
export type PressedA11yProps = AccessibilityProps & { 'aria-pressed'?: boolean };

/**
 * Builds the accessibility props of a pressable two-state button.
 *
 * React Native has no `aria-pressed`, so native platforms use the
 * `togglebutton` role with `accessibilityState.checked` (announced as
 * "switch button, on/off" by TalkBack and VoiceOver). react-native-web ignores
 * `accessibilityState` and would emit an invalid `role="togglebutton"`, so on
 * web the props become `role="button"` + `aria-pressed`, matching the web SDK.
 *
 * @param pressed - Whether the button is currently on.
 * @param disabled - Whether the button is disabled.
 * @returns Props to spread on the `Pressable`.
 */
export function pressedA11yProps(
  pressed: boolean,
  disabled: boolean
): PressedA11yProps {
  if (Platform.OS === 'web') {
    return {
      accessibilityRole: 'button',
      'aria-pressed': pressed,
      'aria-disabled': disabled,
    };
  }
  return {
    accessibilityRole: 'togglebutton',
    accessibilityState: { checked: pressed, disabled },
  };
}
