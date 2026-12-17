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
