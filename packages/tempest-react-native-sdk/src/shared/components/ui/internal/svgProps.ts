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

/** Press props for a `react-native-svg` shape on the current platform. */
export type SvgPressProps = { onPress?: () => void; onClickCapture?: () => void };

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

/**
 * Makes a `react-native-svg` shape respond to a tap or click.
 *
 * On web, `onPress` on a shape makes react-native-svg attach the touchable
 * mixin's responder handlers (`onStartShouldSetResponder`,
 * `onResponderTerminationRequest`, ...) to the DOM element, which React flags
 * as unknown event handlers (react-native-web wires the responder system only
 * into its own `View`). Web gets a plain DOM click handler instead; Android
 * and iOS keep `onPress`. The handler goes on
 * `onClickCapture`, not `onClick`: react-native-svg's web `prepare` always
 * overwrites `onClick` with the shape's `onPress` (even when that is
 * `undefined`), and a shape has no children, so the capture phase fires on
 * the same click.
 *
 * @param onPress - Handler to run, or `undefined` for a shape that is not
 *   interactive.
 * @returns Props to spread on the shape.
 */
export function svgPressProps(onPress: (() => void) | undefined): SvgPressProps {
  if (!onPress) {
    return {};
  }
  return Platform.OS === 'web' ? { onClickCapture: onPress } : { onPress };
}
