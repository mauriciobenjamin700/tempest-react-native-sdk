import type { AnchorRect } from '../internal/anchorPosition';

import type { ContextMenuItem } from './index';

/** The part of a press, long press or `contextmenu` event that carries the pointer. */
export type PointerLike = {
  nativeEvent: { pageX?: number; pageY?: number; clientX?: number; clientY?: number };
};

/** Whether a {@link ContextMenuItem} is a separator. */
export function isSeparator(item: ContextMenuItem): item is { separator: true } {
  return 'separator' in item && item.separator === true;
}

/**
 * Zero-size anchor at the pointer: `clientX/Y` on web (window coordinates, as
 * the `Modal` is), `pageX/Y` from a touch.
 */
export function pointOf(event: PointerLike): AnchorRect {
  const { pageX, pageY, clientX, clientY } = event.nativeEvent;
  return { x: clientX ?? pageX ?? 0, y: clientY ?? pageY ?? 0, width: 0, height: 0 };
}
