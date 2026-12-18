import { useCallback, useEffect, useEffectEvent, useRef } from 'react';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from 'react-native';

type Box = { x: number; width: number };

/**
 * Horizontal offset that brings `tab` fully into a viewport of `width`
 * starting at `scrollX`, or `undefined` when it is already visible. Native
 * port of the web `revealTab`: only the tab list scrolls, never the page.
 *
 * @param tab - Tab box inside the list content.
 * @param scrollX - Current horizontal offset of the list.
 * @param width - Visible width of the list.
 * @param margin - Space kept between the tab and the edge.
 * @returns The new offset, or `undefined` to stay put.
 */
export function revealOffset(tab: Box, scrollX: number, width: number, margin = 0) {
  const left = tab.x - margin;
  const right = tab.x + tab.width + margin;
  if (left < scrollX) return Math.max(0, left);
  if (right > scrollX + width) return right - width;
  return undefined;
}

/**
 * Keeps the active tab of a horizontally scrolling tab list visible: on
 * mount (a deep link opening on the last tab) and whenever the active id
 * changes, including a controlled `activeId` set elsewhere. A parent
 * re-render with the same active id leaves the list where the user swiped
 * it; a resize of the list or of the active tab reveals it again.
 *
 * @param activeId - Id of the active tab.
 * @param margin - Space kept between the tab and the list edge.
 * @returns Ref and handlers to spread on the `ScrollView` and each tab.
 */
export function useRevealActiveTab(activeId: string | undefined, margin: number) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const boxes = useRef(new Map<string, Box>());
  const viewport = useRef({ x: 0, width: 0 });

  const reveal = useCallback(
    (id: string | undefined): void => {
      const box = id === undefined ? undefined : boxes.current.get(id);
      if (!box || viewport.current.width === 0) return;
      const next = revealOffset(box, viewport.current.x, viewport.current.width, margin);
      if (next !== undefined) {
        viewport.current.x = next;
        scrollRef.current?.scrollTo({ x: next, animated: true });
      }
    },
    [margin]
  );

  const revealActive = useEffectEvent(() => reveal(activeId));

  useEffect(() => {
    revealActive();
  }, [activeId]);

  return {
    scrollRef,
    reveal,
    onListLayout: (event: LayoutChangeEvent) => {
      viewport.current.width = event.nativeEvent.layout.width;
      reveal(activeId);
    },
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      viewport.current.x = event.nativeEvent.contentOffset.x;
    },
    onTabLayout: (id: string) => (event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;
      boxes.current.set(id, { x, width });
      if (id === activeId) reveal(id);
    },
  };
}
