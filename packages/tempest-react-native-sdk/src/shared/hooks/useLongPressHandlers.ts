import { useCallback, useRef } from 'react';

import { useLatestRef } from './useLatestRef';

/** Event with an optional `preventDefault`, as both DOM and RN events carry. */
interface PreventableEvent {
  preventDefault?: () => void;
}

/** Touch event shape read for the movement tolerance (RN `GestureResponderEvent`). */
interface TouchLikeEvent {
  nativeEvent?: { pageX?: number; pageY?: number };
}

const MOVE_TOLERANCE = 10;

/**
 * Handlers produced by {@link useLongPressHandlers}, ready to spread on a
 * `View` or `Pressable`.
 */
export interface LongPressHandlers {
  /** Starts the hold timer on mouse press (web). */
  onMouseDown: () => void;
  /** Cancels the hold on mouse release (web). */
  onMouseUp: () => void;
  /** Cancels the hold when the pointer leaves (web). */
  onMouseLeave: () => void;
  /** Starts the hold timer on touch start (all platforms). */
  onTouchStart: (event?: TouchLikeEvent) => void;
  /** Cancels the hold when the touch ends. */
  onTouchEnd: () => void;
  /** Cancels the hold when the finger moves beyond a 10 dp tolerance. */
  onTouchMove: (event?: TouchLikeEvent) => void;
  /** Cancels the hold when the OS takes the touch over (native). */
  onTouchCancel: () => void;
  /** Fires the long press immediately (web right-click parity). */
  onContextMenu: (event: PreventableEvent) => void;
}

/** Options for {@link useLongPressHandlers}. */
export interface UseLongPressHandlersOptions {
  /** Hold duration in ms before `onLongPress` fires. `500` by default. */
  delayMs?: number;
  /** When `true`, every handler is a no-op. */
  disabled?: boolean;
}

/** Return shape of {@link useLongPressHandlers}. */
export type UseLongPressHandlersResult = LongPressHandlers & {
  /** Whether the most recent interaction fired a long press; guard `onPress` with it. */
  wasLongPress: () => boolean;
};

/**
 * Returns handler props that detect a long press (touch or mouse hold) and
 * call `onLongPress` once after `delayMs`.
 *
 * Same options and result as the web SDK's `useLongPressHandlers`, plus
 * `onTouchCancel` (the OS can cancel a native touch, e.g. when a parent
 * `ScrollView` takes it over). `onTouchMove` tolerates 10 dp of movement
 * when the event carries coordinates: native touch screens report move
 * events for finger jitter, which would otherwise cancel every hold. The touch handlers work on Android, iOS and
 * web; the mouse and `contextmenu` handlers only fire on the web. Guard the
 * press that follows a hold with `wasLongPress()`.
 *
 * @param onLongPress Callback fired once the hold threshold is reached.
 * @param options `delayMs` and `disabled`.
 * @returns The spreadable handlers plus `wasLongPress()`.
 */
export function useLongPressHandlers(
  onLongPress: () => void,
  options: UseLongPressHandlersOptions = {}
): UseLongPressHandlersResult {
  const { delayMs = 500, disabled = false } = options;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firedRef = useRef(false);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const callbackRef = useLatestRef(onLongPress);

  const clear = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    if (disabled) return;
    firedRef.current = false;
    clear();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      firedRef.current = true;
      callbackRef.current();
    }, delayMs);
  }, [disabled, clear, delayMs, callbackRef]);

  const onTouchStart = useCallback(
    (event?: TouchLikeEvent) => {
      const { pageX, pageY } = event?.nativeEvent ?? {};
      originRef.current =
        typeof pageX === 'number' && typeof pageY === 'number' ? { x: pageX, y: pageY } : null;
      start();
    },
    [start]
  );

  const onTouchMove = useCallback(
    (event?: TouchLikeEvent) => {
      const origin = originRef.current;
      const { pageX, pageY } = event?.nativeEvent ?? {};
      if (origin && typeof pageX === 'number' && typeof pageY === 'number') {
        if (Math.hypot(pageX - origin.x, pageY - origin.y) <= MOVE_TOLERANCE) return;
      }
      clear();
    },
    [clear]
  );

  const onContextMenu = useCallback(
    (event: PreventableEvent) => {
      if (disabled) return;
      event.preventDefault?.();
      firedRef.current = true;
      callbackRef.current();
    },
    [disabled, callbackRef]
  );

  const wasLongPress = useCallback(() => firedRef.current, []);

  return {
    onMouseDown: start,
    onMouseUp: clear,
    onMouseLeave: clear,
    onTouchStart,
    onTouchEnd: clear,
    onTouchMove,
    onTouchCancel: clear,
    onContextMenu,
    wasLongPress,
  };
}
