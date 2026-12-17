import { type ComponentRef, type RefObject, useEffect } from 'react';
import type { ScrollView } from 'react-native';

type VerticalBounds = { top: number; bottom: number };

type ScrollableDomNode = {
  scrollTop: number;
  getBoundingClientRect: () => DOMRect;
  querySelectorAll: (selector: string) => ArrayLike<{ getBoundingClientRect?: () => DOMRect }>;
};

/**
 * Computes the vertical scroll adjustment needed to keep `item` inside `box`.
 *
 * @param item - Option bounds.
 * @param box - Scroll container bounds.
 * @returns `0` when visible, negative when above, positive when below.
 */
export function revealDelta(item: VerticalBounds, box: VerticalBounds): number {
  if (item.top < box.top) {
    return item.top - box.top;
  }
  if (item.bottom > box.bottom) {
    return item.bottom - box.bottom;
  }
  return 0;
}

/**
 * Scrolls the web dropdown `ScrollView` just enough to keep the keyboard-active
 * `[role="option"]` visible without calling `scrollIntoView` (which would scroll
 * the enclosing page). No-op when `ready` is false or no DOM node is present.
 *
 * @param scrollRef - Ref to the dropdown `ScrollView`.
 * @param activeIndex - Currently highlighted option index.
 * @param ready - Whether the dropdown is open and positioned.
 */
export function useRevealActiveOption(
  scrollRef: RefObject<ComponentRef<typeof ScrollView> | null>,
  activeIndex: number,
  ready: boolean
): void {
  useEffect(() => {
    if (!ready) {
      return;
    }
    const scrollable = scrollRef.current as
      | (ComponentRef<typeof ScrollView> & { getScrollableNode?: () => unknown })
      | null;
    const node = scrollable?.getScrollableNode?.() as ScrollableDomNode | null | undefined;
    if (
      !node ||
      typeof node.getBoundingClientRect !== 'function' ||
      typeof node.querySelectorAll !== 'function'
    ) {
      return;
    }
    const item = node.querySelectorAll('[role="option"]')[activeIndex];
    if (!item || typeof item.getBoundingClientRect !== 'function') {
      return;
    }
    node.scrollTop += revealDelta(item.getBoundingClientRect(), node.getBoundingClientRect());
  }, [scrollRef, activeIndex, ready]);
}
