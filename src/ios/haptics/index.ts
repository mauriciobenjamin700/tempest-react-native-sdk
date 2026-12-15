import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Haptic presets named after the iOS Human Interface Guidelines' feedback
 * kinds, so call sites say what happened rather than how hard to buzz.
 */
export type HapticPreset =
  | 'selection'
  | 'success'
  | 'warning'
  | 'error'
  | 'light'
  | 'medium'
  | 'heavy'
  | 'soft'
  | 'rigid';

/**
 * When to use each {@link HapticPreset}, per the HIG. Exposed for docs,
 * pickers of presets and tests.
 */
export const HAPTIC_PRESETS: Readonly<Record<HapticPreset, string>> = {
  selection: 'A value changed: picker wheel tick, segmented control, slider step.',
  success: 'A task finished: form submitted, payment confirmed.',
  warning: 'A task needs attention: validation hint, approaching a limit.',
  error: 'A task failed: wrong PIN, rejected request.',
  light: 'A small element snapped or collided: toggle, small drag end.',
  medium: 'A standard element snapped: card drop, sheet detent.',
  heavy: 'A large element landed: full-screen transition end.',
  soft: 'A flexible, cushioned impact: pull-to-refresh release.',
  rigid: 'A firm, precise impact: hard stop at a boundary.',
};

/**
 * Plays an iOS haptic preset through `expo-haptics`.
 *
 * Never rejects: iOS silently skips haptics in Low Power Mode, with the
 * Taptic Engine off, while the camera or dictation is active, and a failure
 * here must not break the action that triggered it.
 *
 * iOS-only (`tempest-react-native-sdk/ios`): throws in `__DEV__` and does
 * nothing in production on other platforms, where Android uses
 * `performAndroidHapticsAsync` constants instead of these presets.
 *
 * @param preset - The kind of feedback. Default `selection`.
 * @returns Resolves once the feedback was requested.
 * @throws {Error} In `__DEV__` when `Platform.OS` is not `'ios'`.
 */
export async function triggerHaptic(preset: HapticPreset = 'selection'): Promise<void> {
  if (Platform.OS !== 'ios') {
    if (__DEV__) {
      throw new Error(
        `[tempest-react-native-sdk/ios] triggerHaptic is iOS-only and was called on "${Platform.OS}".`
      );
    }
    return;
  }
  try {
    await playPreset(preset);
  } catch {
    return;
  }
}

/**
 * Maps a preset onto the matching `expo-haptics` call.
 *
 * @param preset - The kind of feedback.
 * @returns The `expo-haptics` promise.
 */
function playPreset(preset: HapticPreset): Promise<void> {
  switch (preset) {
    case 'selection':
      return Haptics.selectionAsync();
    case 'success':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    case 'warning':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    case 'error':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    case 'light':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    case 'medium':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    case 'heavy':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    case 'soft':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    case 'rigid':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
  }
}
