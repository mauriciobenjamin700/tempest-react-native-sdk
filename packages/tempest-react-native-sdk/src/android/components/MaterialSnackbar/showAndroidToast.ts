import { ToastAndroid } from 'react-native';

import { assertAndroidPlatform } from '../../platform';

/** Duration of {@link showAndroidToast}: about 2 s (`short`) or 3.5 s (`long`). */
export type AndroidToastDuration = 'short' | 'long';

/**
 * Shows a system `ToastAndroid` message: plain text, no action, rendered by
 * the OS above every app window (it survives navigation and app backgrounding).
 * For an in-app Material snackbar with an action, use `useMaterialSnackbar`.
 *
 * Android-only: throws in development on other platforms and does nothing in
 * production.
 *
 * @param message - Text to show.
 * @param duration - Default `'short'`.
 */
export function showAndroidToast(message: string, duration: AndroidToastDuration = 'short'): void {
  if (!assertAndroidPlatform('showAndroidToast')) {
    return;
  }
  ToastAndroid.show(message, duration === 'long' ? ToastAndroid.LONG : ToastAndroid.SHORT);
}
