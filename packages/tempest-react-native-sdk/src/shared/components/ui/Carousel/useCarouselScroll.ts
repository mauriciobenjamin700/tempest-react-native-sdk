import { type RefObject, useEffect, useRef, useState } from 'react';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from 'react-native';

/** Layout and scroll handlers wiring the `Carousel` index to its `ScrollView`. */
export type CarouselScroll = {
  width: number;
  onLayout: (event: LayoutChangeEvent) => void;
  onScrollBeginDrag: () => void;
  onMomentumScrollEnd: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

/**
 * Keeps a horizontal paging `ScrollView` and the active index in sync both
 * ways: an index change (arrow, dot, keyboard or controlled prop) scrolls the
 * track, and a drag that settles on another page reports it through
 * `onSwipe`. Every settled drag re-aligns the track to `current`, so a
 * controlled parent that ignores the change snaps the slide back. The
 * viewport width is measured on layout because slides are one viewport wide
 * (`translateX(-index * 100%)` on the web SDK).
 *
 * iOS also emits `onMomentumScrollEnd` for an animated `scrollTo`, possibly
 * mid-way when a second tap restarts the animation. Those events are ignored
 * until a drag begins, so two quick "next" taps never pull the index back to
 * a stale page. On web react-native-web never fires the event; `Carousel`
 * turns scrolling off there.
 *
 * @param scrollRef - Ref attached to the `ScrollView`.
 * @param current - Active index.
 * @param onSwipe - Called with the page a drag settled on.
 * @returns The measured width and the handlers for the viewport and track.
 */
export function useCarouselScroll(
  scrollRef: RefObject<ScrollViewInstance | null>,
  current: number,
  onSwipe: (index: number) => void
): CarouselScroll {
  const [width, setWidth] = useState(0);
  const [settled, setSettled] = useState(0);
  const programmatic = useRef(false);
  const prevWidthRef = useRef(0);

  useEffect(() => {
    if (width <= 0) return;
    const widthChanged = prevWidthRef.current !== width;
    prevWidthRef.current = width;
    programmatic.current = true;
    scrollRef.current?.scrollTo({
      x: current * width,
      animated: !widthChanged,
    });
  }, [scrollRef, current, width, settled]);

  return {
    width,
    onLayout: (event) => setWidth(event.nativeEvent.layout.width),
    onScrollBeginDrag: () => {
      programmatic.current = false;
    },
    onMomentumScrollEnd: (event) => {
      if (width <= 0 || programmatic.current) return;
      onSwipe(Math.round(event.nativeEvent.contentOffset.x / width));
      setSettled((value) => value + 1);
    },
  };
}
