import { type RefObject, useEffect, useRef, useState } from 'react';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from 'react-native';

/** Wiring between the `Carousel` index and its paging `ScrollView`. */
export type CarouselScroll = {
  scrollRef: RefObject<ScrollViewInstance | null>;
  width: number;
  onLayout: (event: LayoutChangeEvent) => void;
  onMomentumScrollEnd: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

/**
 * Keeps a horizontal paging `ScrollView` and the active index in sync both
 * ways: an index change (arrow, dot, keyboard or controlled prop) scrolls the
 * track, and a swipe that settles on another page reports it through
 * `onSwipe`. Every settled swipe re-aligns the track to `current`, so a
 * controlled parent that ignores the change snaps the slide back. The viewport width is measured on layout because slides are one
 * viewport wide (`translateX(-index * 100%)` on the web SDK).
 *
 * @param current - Active index.
 * @param onSwipe - Called with the page a swipe settled on.
 * @returns Props and refs for the `ScrollView`.
 */
export function useCarouselScroll(current: number, onSwipe: (index: number) => void): CarouselScroll {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [settled, setSettled] = useState(0);

  useEffect(() => {
    if (width > 0) scrollRef.current?.scrollTo({ x: current * width, animated: true });
  }, [current, width, settled]);

  return {
    scrollRef,
    width,
    onLayout: (event) => setWidth(event.nativeEvent.layout.width),
    onMomentumScrollEnd: (event) => {
      if (width <= 0) return;
      onSwipe(Math.round(event.nativeEvent.contentOffset.x / width));
      setSettled((value) => value + 1);
    },
  };
}
