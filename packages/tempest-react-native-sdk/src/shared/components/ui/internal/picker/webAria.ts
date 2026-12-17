import { Platform } from 'react-native';

/** ARIA attributes React Native does not type but react-native-web renders. */
export type WebAriaProps = Record<string, string | boolean | undefined>;

/**
 * Passes DOM-only ARIA attributes (`aria-controls`, `aria-activedescendant`,
 * `aria-autocomplete`, `aria-haspopup`, `aria-multiselectable`) through on web
 * and drops them on Android/iOS, where React Native has no such props and would
 * warn about unknown ones.
 *
 * @param props - Attributes to forward on web.
 * @returns The same attributes on web, an empty object elsewhere.
 */
export function webAriaProps(props: WebAriaProps): WebAriaProps {
  return Platform.OS === 'web' ? props : {};
}

/**
 * Whether the picker renders its web layout (anchored list, input-driven
 * keyboard model) instead of the native bottom sheet.
 *
 * @returns `true` on react-native-web.
 */
export function isWebPicker(): boolean {
  return Platform.OS === 'web';
}
