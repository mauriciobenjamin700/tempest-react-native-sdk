import type { PlatformOSType, PressableProps } from 'react-native';

/**
 * Accessibility props for the {@link PasswordInput} show/hide toggle.
 *
 * The web SDK toggle is a `<button aria-pressed>`. On web, react-native-web
 * forwards `aria-pressed` but has no `togglebutton` role and ignores
 * `accessibilityState`, so the toggle is `role="button"` with
 * `aria-pressed`. On Android/iOS, `accessibilityRole="togglebutton"` with
 * `accessibilityState.checked` is the closest native equivalent: TalkBack
 * and VoiceOver announce the on/off state alongside the flipping label.
 *
 * @param revealed - Whether the password is currently visible.
 * @param disabled - Whether the toggle is disabled.
 * @param os - Platform to build for (`Platform.OS`).
 * @returns Props to spread on the toggle `Pressable`.
 */
export function toggleA11yProps(
  revealed: boolean,
  disabled: boolean,
  os: PlatformOSType
): PressableProps {
  if (os === 'web') {
    return {
      role: 'button',
      'aria-pressed': revealed,
      'aria-disabled': disabled,
    } as PressableProps;
  }
  return {
    accessibilityRole: 'togglebutton',
    accessibilityState: { checked: revealed, disabled },
  };
}
