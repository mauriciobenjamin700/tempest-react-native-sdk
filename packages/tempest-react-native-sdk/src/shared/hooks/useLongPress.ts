import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';
import type { GestureResponderEvent } from 'react-native';

import { useLatestRef } from './useLatestRef';

/** Options for {@link useLongPress}. */
export interface UseLongPressOptions {
  /** Press duration in ms. `500` by default. */
  delay?: number;
  /** Movement (dp) beyond which the press is cancelled. `10` by default. */
  moveThreshold?: number;
}

/** Touch props returned by {@link useLongPress}, to spread on the pressed view. */
export interface LongPressTouchProps {
  onTouchStart: (event: GestureResponderEvent) => void;
  onTouchMove: (event: GestureResponderEvent) => void;
  onTouchEnd: () => void;
  onTouchCancel: () => void;
}

interface DomTarget {
  addEventListener: (type: string, listener: (event: PointerEvent) => void) => void;
  removeEventListener: (type: string, listener: (event: PointerEvent) => void) => void;
}

function isDomTarget(node: unknown): node is DomTarget {
  return typeof (node as DomTarget | null)?.addEventListener === 'function';
}

/**
 * Detects a long press: fires `fn` after `delay` ms of holding, cancelled by
 * moving beyond `moveThreshold` or releasing early.
 *
 * Same arguments as the web SDK's `useLongPress`. Platform divergence: a
 * native view ref cannot take event listeners, so on Android and iOS spread
 * the returned touch props on the same view
 * (`<View ref={ref} {...useLongPress(ref, fn)}>`). On the web the hook also
 * listens to pointer events on `ref.current`, as the web SDK does; both paths
 * share one timer, so spreading the props there is harmless. For a plain
 * pressable, `Pressable`'s own `onLongPress` + `delayLongPress` is the
 * idiomatic alternative.
 *
 * @param ref Ref to the pressed element.
 * @param fn Callback fired once per long press.
 * @param options `delay` and `moveThreshold`.
 * @returns Touch props to spread on the pressed view.
 */
export function useLongPress<T>(
  ref: RefObject<T | null>,
  fn: () => void,
  options: UseLongPressOptions = {}
): LongPressTouchProps {
  const { delay = 500, moveThreshold = 10 } = options;
  const fnRef = useLatestRef(fn);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startRef = useRef({ x: 0, y: 0 });

  const cancel = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const start = useCallback(
    (x: number, y: number) => {
      startRef.current = { x, y };
      cancel();
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        fnRef.current();
      }, delay);
    },
    [cancel, delay, fnRef]
  );

  const move = useCallback(
    (x: number, y: number) => {
      if (timerRef.current === null) return;
      const { x: startX, y: startY } = startRef.current;
      if (Math.hypot(x - startX, y - startY) > moveThreshold) cancel();
    },
    [cancel, moveThreshold]
  );

  useEffect(() => {
    const node = ref.current;
    if (!isDomTarget(node)) return cancel;
    const onDown = (event: PointerEvent) => start(event.clientX, event.clientY);
    const onMove = (event: PointerEvent) => move(event.clientX, event.clientY);
    const events = ['pointerup', 'pointercancel', 'pointerleave'];
    node.addEventListener('pointerdown', onDown);
    node.addEventListener('pointermove', onMove);
    events.forEach((type) => node.addEventListener(type, cancel));
    return () => {
      cancel();
      node.removeEventListener('pointerdown', onDown);
      node.removeEventListener('pointermove', onMove);
      events.forEach((type) => node.removeEventListener(type, cancel));
    };
  }, [ref, start, move, cancel]);

  return useMemo<LongPressTouchProps>(
    () => ({
      onTouchStart: (event) => start(event.nativeEvent.pageX, event.nativeEvent.pageY),
      onTouchMove: (event) => move(event.nativeEvent.pageX, event.nativeEvent.pageY),
      onTouchEnd: cancel,
      onTouchCancel: cancel,
    }),
    [start, move, cancel]
  );
}
