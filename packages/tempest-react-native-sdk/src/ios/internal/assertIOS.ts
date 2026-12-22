import { Platform } from 'react-native';

/**
 * Enforces the platform contract of `tempest-react-native-sdk/ios` for one
 * component render.
 *
 * On iOS it returns `true`. Anywhere else it throws in development, so the
 * mistake is caught the first time the screen opens, and returns `false` in a
 * production bundle, so the caller renders `null` instead of crashing a user.
 *
 * @param name - Public name of the component, used in the error message.
 * @returns `true` when rendering on iOS.
 * @throws {Error} In `__DEV__` when `Platform.OS` is not `'ios'`.
 */
export function assertIOS(name: string): boolean {
  if (Platform.OS === 'ios') {
    return true;
  }
  if (__DEV__) {
    throw new Error(
      `[tempest-react-native-sdk/ios] <${name}> is iOS-only and was rendered on ` +
        `"${Platform.OS}". Render it inside a Platform.OS === 'ios' branch, or use ` +
        'the cross-platform component from the root entry.'
    );
  }
  return false;
}

/**
 * Checks that an iOS-only symbol is being used on iOS: the counterpart of
 * `assertAndroidPlatform` from `tempest-react-native-sdk/android`, for an app's
 * own iOS-only hooks and helpers.
 *
 * In development it throws off iOS, so a wrong-platform call fails loudly;
 * in production it returns `false` and the caller degrades to a no-op.
 *
 * @param symbol - Public name of the caller, used in the error message.
 * @returns `true` on iOS; `false` elsewhere in production.
 * @throws Error in development (`__DEV__`) when `Platform.OS` is not `'ios'`.
 */
export function assertIOSPlatform(symbol: string): boolean {
  if (Platform.OS === 'ios') {
    return true;
  }
  if (__DEV__) {
    throw new Error(
      `${symbol} is iOS-only (imported from "tempest-react-native-sdk/ios") ` +
        `but rendered on "${Platform.OS}". Render it from an *.ios.tsx file or ` +
        `behind Platform.OS === 'ios'.`
    );
  }
  return false;
}
