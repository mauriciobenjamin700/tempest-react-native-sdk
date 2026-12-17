import type { ComponentType } from 'react';
import { Platform } from 'react-native';

/**
 * Checks that an Android-only symbol is being used on Android.
 *
 * Every export of `tempest-react-native-sdk/android` calls this first, so a
 * wrong-platform import fails loudly while developing instead of rendering a
 * native view that does not exist on iOS or the web. In production builds the
 * check never throws: the caller degrades to a no-op (components render
 * `null`, hooks return inert values), so a stray import cannot crash a
 * shipped app.
 *
 * @param symbol - Public name of the caller, used in the error message.
 * @returns `true` on Android; `false` elsewhere in production.
 * @throws Error in development (`__DEV__`) when `Platform.OS` is not `'android'`.
 */
export function assertAndroidPlatform(symbol: string): boolean {
  if (Platform.OS === 'android') {
    return true;
  }
  if (__DEV__) {
    throw new Error(
      `${symbol} is Android-only (imported from "tempest-react-native-sdk/android") ` +
        `but rendered on "${Platform.OS}". Render it from an *.android.tsx file or ` +
        `behind Platform.OS === 'android'.`
    );
  }
  return false;
}

/**
 * Wraps an Android-only component so it obeys {@link assertAndroidPlatform}:
 * it throws in development and renders `null` in production on any other
 * platform. The inner component only mounts on Android, so its hooks never run
 * against a missing native module.
 *
 * @param symbol - Public name of the component, used in the error message.
 * @param Component - Implementation that is only mounted on Android.
 * @returns The guarded component.
 */
export function androidOnly<P extends object>(
  symbol: string,
  Component: ComponentType<P>
): ComponentType<P> {
  function AndroidOnly(props: P) {
    return assertAndroidPlatform(symbol) ? <Component {...props} /> : null;
  }
  AndroidOnly.displayName = symbol;
  return AndroidOnly;
}
