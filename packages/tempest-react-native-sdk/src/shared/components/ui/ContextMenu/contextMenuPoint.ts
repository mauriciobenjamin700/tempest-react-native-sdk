import { Platform } from 'react-native';

import type { AnchorRect } from '../internal/anchorPosition';
import type { ContextMenuItem } from './types';

type PointerCoords = {
  pageX?: number;
  pageY?: number;
  clientX?: number;
  clientY?: number;
  type?: string;
};

/** The part of a press, long press or `contextmenu` event that carries the pointer. */
export type PointerLike = PointerCoords & {
  nativeEvent?: PointerCoords;
};

/** Whether a {@link ContextMenuItem} is a separator. */
export function isSeparator(item: ContextMenuItem): item is { separator: true } {
  return 'separator' in item && item.separator === true;
}

/**
 * Zero-size anchor at the pointer: `clientX/Y` on web (window coordinates, as
 * the `Modal` is), or `pageX/Y` (subtracting `window.scrollX/Y` on web).
 * Returns `null` when the event carries no coordinates (e.g. keyboard Enter
 * or screen-reader activation), so the caller can measure the trigger.
 */
export function pointOf(event: PointerLike | undefined): AnchorRect | null {
  const source = event?.nativeEvent ?? event;
  if (!source) return null;

  if (typeof source.clientX === 'number' && typeof source.clientY === 'number') {
    return { x: source.clientX, y: source.clientY, width: 0, height: 0 };
  }

  if (typeof source.pageX === 'number' && typeof source.pageY === 'number') {
    const scrollX =
      Platform.OS === 'web' && typeof window !== 'undefined' ? (window.scrollX ?? 0) : 0;
    const scrollY =
      Platform.OS === 'web' && typeof window !== 'undefined' ? (window.scrollY ?? 0) : 0;
    return { x: source.pageX - scrollX, y: source.pageY - scrollY, width: 0, height: 0 };
  }

  return null;
}
