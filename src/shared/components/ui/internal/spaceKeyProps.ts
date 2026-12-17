import { type KeyDownEvent, Platform } from 'react-native';

/** Props to spread on a `Pressable` so the Space key activates it on web. */
export type SpaceKeyProps = {
  onKeyDown?: (event: KeyDownEvent) => void;
};

/**
 * Makes the Space key activate a non-button `Pressable` on web.
 *
 * react-native-web only turns Space into `onPress` when the role is
 * button-like, so `checkbox`, `switch` and `radio` pressables would only
 * respond to Enter, unlike the native `<input>` the web SDK renders and the
 * ARIA APG keyboard contract. On web this returns an `onKeyDown` that calls
 * `onActivate` on Space (ignoring auto-repeat) and prevents the page scroll.
 * The key is read from `event.nativeEvent`, which is the DOM `KeyboardEvent`
 * on react-native-web and the RN `KeyEvent` elsewhere. Events bubbling from a
 * nested focusable element (`event.target !== event.currentTarget`, e.g. a text
 * input inside a label) are left alone so Space can still be typed there. On
 * native, where Pressable already activates through the accessibility action,
 * the caller's `onKeyDown` is returned untouched.
 *
 * @param onActivate - Same handler the `Pressable` uses for `onPress`.
 * @param disabled - When `true`, Space is ignored.
 * @param onKeyDown - Caller-provided handler, always invoked first.
 * @returns Props to spread on the `Pressable`.
 */
export function spaceKeyProps(
  onActivate: () => void,
  disabled: boolean,
  onKeyDown?: (event: KeyDownEvent) => void
): SpaceKeyProps {
  if (Platform.OS !== 'web') {
    return onKeyDown ? { onKeyDown } : {};
  }
  return {
    onKeyDown: (event) => {
      onKeyDown?.(event);
      if (event.target !== event.currentTarget) {
        return;
      }
      const { key, repeat } = event.nativeEvent;
      if (key !== ' ' && key !== 'Spacebar') {
        return;
      }
      event.preventDefault();
      if (disabled || repeat) {
        return;
      }
      onActivate();
    },
  };
}
