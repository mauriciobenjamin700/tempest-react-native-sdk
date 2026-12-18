import { useRef } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import {
  useExclusiveGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';

import { clampNumber } from './sliderMath';

/** Input of {@link useTrackGesture}. */
export type TrackGestureOptions = {
  /** Turns both gestures off. */
  disabled: boolean;
  /** Horizontal padding between the touch area edge and the track ends. */
  inset: number;
  /** Fires when a drag starts or a tap lands, with the ratio along the track. */
  onGrab: (ratio: number) => void;
  /** Fires on every drag move, with the ratio along the track. */
  onDrag: (ratio: number) => void;
};

/**
 * Tap-to-jump plus horizontal drag over a slider track, built on the
 * gesture-handler v3 hook API.
 *
 * The callbacks run on the JS thread (`runOnJS`) on purpose: the sliders are
 * controlled, so the thumb must follow the `value` the parent commits (which
 * may be clamped or rejected), not a UI-thread shared value that could drift
 * from it. The pan activates only after 4px of horizontal travel and fails
 * after 12px of vertical travel, so a slider inside a `ScrollView` does not
 * steal vertical scrolls. Pass `touchAction="pan-y"` to `GestureDetector` so
 * touch browsers can still scroll the page vertically. Requires a
 * `GestureHandlerRootView` ancestor, which `TempestProvider` already renders.
 *
 * @param options - {@link TrackGestureOptions}.
 * @returns The composed gesture for `GestureDetector` and the `onLayout` that
 *   measures the track.
 */
export function useTrackGesture({ disabled, inset, onGrab, onDrag }: TrackGestureOptions) {
  const width = useRef(0);
  const toRatio = (x: number): number => {
    const usable = width.current - inset * 2;
    return usable > 0 ? clampNumber((x - inset) / usable, 0, 1) : 0;
  };

  const pan = usePanGesture({
    runOnJS: true,
    enabled: !disabled,
    activeOffsetX: [-4, 4],
    failOffsetY: [-12, 12],
    onActivate: (event) => onGrab(toRatio(event.x)),
    onUpdate: (event) => onDrag(toRatio(event.x)),
  });
  const tap = useTapGesture({
    runOnJS: true,
    enabled: !disabled,
    onActivate: (event) => onGrab(toRatio(event.x)),
  });
  const gesture = useExclusiveGestures(pan, tap);

  const onLayout = (event: LayoutChangeEvent): void => {
    width.current = event.nativeEvent.layout.width;
  };

  return { gesture, onLayout };
}
