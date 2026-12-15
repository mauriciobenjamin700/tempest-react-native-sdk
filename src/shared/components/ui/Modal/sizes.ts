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
