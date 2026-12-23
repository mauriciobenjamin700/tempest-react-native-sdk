import type { ViewStyle } from 'react-native';

import type { DrawerPlacement } from './index';

/** Window width under which `mobilePlacement` applies (the web SDK's `md`). */
export const DRAWER_MOBILE_BREAKPOINT = 768;

/** Side panel width cap, ported from the web SDK's `min(420px, 92vw)`. */
const SIDE_MAX_WIDTH = 420;
const SIDE_RATIO = 0.92;

/** Top/bottom panel height cap, ported from the web SDK's `min(70vh, 480px)`. */
const EDGE_MAX_HEIGHT = 480;
const EDGE_RATIO = 0.7;

type Insets = { top: number; right: number; bottom: number; left: number };

/** Options of {@link getDrawerFrame}. */
export type DrawerFrameOptions = {
  /**
   * Top/bottom panels take the height of their content instead of the fixed
   * `min(70vh, 480px)`; that value becomes the `maxHeight`. Side panels ignore it.
   */
  fitContent?: boolean;
};

/** Geometry of a drawer panel for one placement. */
export type DrawerFrame = {
  /** Absolute position, size and safe-area padding of the panel. */
  frame: ViewStyle;
  /** Distance the panel starts off-screen before sliding in, in px. */
  offset: number;
  /** Axis the entrance slides along. */
  axis: 'x' | 'y';
};

/**
 * Resolves where a drawer panel sits and where it slides in from.
 *
 * The panel pads itself by the safe-area insets of the edges it touches,
 * like the web SDK's `--tempest-safe-area-*` padding, so content clears the
 * notch, the status bar and the home indicator. Top/bottom panels are also
 * capped at the height of their window area, which shrinks while the iOS
 * keyboard is up, so a bottom sheet never grows past the top of the screen.
 *
 * @param placement - Edge the panel is anchored to.
 * @param window - Current window size.
 * @param insets - Safe-area insets.
 * @param options - `fitContent` sizes top/bottom panels to their content.
 * @returns The panel frame, entrance offset and axis.
 */
export function getDrawerFrame(
  placement: DrawerPlacement,
  window: { width: number; height: number },
  insets: Insets,
  options: DrawerFrameOptions = {}
): DrawerFrame {
  const width = Math.min(SIDE_MAX_WIDTH, window.width * SIDE_RATIO);
  const height = Math.min(EDGE_MAX_HEIGHT, window.height * EDGE_RATIO);
  const vertical = { top: 0, bottom: 0, width, paddingTop: insets.top, paddingBottom: insets.bottom };
  const horizontal: ViewStyle = {
    left: 0,
    right: 0,
    ...(options.fitContent ? { maxHeight: height } : { height, maxHeight: '100%' }),
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };
  switch (placement) {
    case 'left':
      return { frame: { ...vertical, left: 0, paddingLeft: insets.left }, offset: -width, axis: 'x' };
    case 'top':
      return { frame: { ...horizontal, top: 0, paddingTop: insets.top }, offset: -height, axis: 'y' };
    case 'bottom':
      return {
        frame: { ...horizontal, bottom: 0, paddingBottom: insets.bottom },
        offset: height,
        axis: 'y',
      };
    case 'right':
      return { frame: { ...vertical, right: 0, paddingRight: insets.right }, offset: width, axis: 'x' };
  }
}
