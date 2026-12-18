import type { ViewStyle } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';

import type { ModalSize } from './index';

/**
 * Maximum dialog width per {@link ModalSize}, in px. Ported from the web
 * SDK's `Modal.module.css` (`.sm` 400px … `.size3Xl` 1440px).
 */
export const MODAL_MAX_WIDTH: Record<ModalSize, number> = {
  sm: 400,
  md: 560,
  lg: 800,
  xl: 1024,
  '2xl': 1280,
  '3xl': 1440,
};

/**
 * Viewport width under which `fullscreenOnMobile` takes the whole screen.
 * Ported from the web SDK's `@media (max-width: 639.98px)` rule.
 */
export const MODAL_MOBILE_BREAKPOINT = 640;

/**
 * Padding of a fullscreen dialog: every safe-area inset, so the header and
 * body clear the status bar, the home indicator and, in landscape, the
 * notch on the left or right edge.
 *
 * @param insets - Safe-area insets.
 * @returns Padding style for the fullscreen dialog.
 */
export function fullscreenPadding(insets: EdgeInsets): ViewStyle {
  return {
    paddingTop: insets.top,
    paddingBottom: insets.bottom,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };
}
