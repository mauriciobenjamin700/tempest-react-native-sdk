import { Platform } from 'react-native';

/**
 * Accessibility props for a `react-native-svg` drawing, in the vocabulary the
 * current platform understands.
 */
export type SvgAccessibilityProps = {
  accessible?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: 'image';
  accessibilityElementsHidden?: boolean;
  importantForAccessibility?: 'no-hide-descendants';
  'aria-hidden'?: boolean;
};

/**
 * Hides a `react-native-svg` drawing from assistive technology.
 *
 * On web the `<Svg>` becomes a raw `<svg>` whose extra props reach the DOM
 * untouched (react-native-web's `createElement` only translates the
 * `accessibility*`/`aria-*` props it knows), so the native-only `accessible`,
 * `accessibilityElementsHidden` and `importantForAccessibility` turn into
 * React "unknown prop" warnings. Web gets the standard `aria-hidden`; Android
 * and iOS keep the native trio that hides the subtree from TalkBack and
 * VoiceOver.
 *
 * @returns Props to spread on the `<Svg>` (or on an icon component that
 *   forwards them to it).
 */
export function hiddenSvgProps(): SvgAccessibilityProps {
  if (Platform.OS === 'web') {
    return { 'aria-hidden': true };
  }
  return { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };
}

/**
 * Exposes a `react-native-svg` drawing as one image named `label`.
 *
 * react-native-web maps `accessibilityLabel` and `accessibilityRole="image"`
 * to `aria-label` and `role="img"`, but leaves the native `accessible` flag on
 * the `<svg>`, where React rejects it; so `accessible` is sent only to Android
 * and iOS, where it groups the drawing into a single focusable element.
 *
 * @param label - Accessible name read by screen readers.
 * @returns Props to spread on the `<Svg>` (or on an icon component that
 *   forwards them to it).
 */
export function labelledSvgProps(label: string): SvgAccessibilityProps {
  const props: SvgAccessibilityProps = { accessibilityLabel: label, accessibilityRole: 'image' };
  return Platform.OS === 'web' ? props : { accessible: true, ...props };
}
