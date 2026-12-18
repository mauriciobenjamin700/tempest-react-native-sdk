import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import {
  Easing,
  interpolate,
  ReduceMotion,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const DEFAULT_SHEET_HEIGHT = 480;
const DISMISS_DISTANCE_THRESHOLD = 70;
const DISMISS_VELOCITY_THRESHOLD = 500;
const UPWARD_DRAG_DAMPING = 0.15;

const EASE_SHEET = Easing.bezier(0.32, 0.72, 0, 1);
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

type UseModalSheetAnimationParams = {
  visible: boolean;
  onClose: () => void;
};

/**
 * Drives the open/close animation and the drag-to-dismiss gesture of `BottomSheet`.
 *
 * `mounted` is raised during render (the "adjust state when a prop changes" pattern)
 * instead of inside the effect, so opening does not trigger a cascading re-render; it
 * is only lowered from the close animation callback, after the sheet has slid out.
 *
 * `onClose` is read through a ref so the pan gesture is created once and never rebuilt
 * when the parent passes a new inline callback on each render, which would otherwise
 * reattach the gesture to the native handler mid-interaction.
 */
export function useBottomSheetAnimation({
  visible,
  onClose,
}: UseModalSheetAnimationParams) {
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) {
    setMounted(true);
  }
  const reducedMotion = useReducedMotion();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const requestClose = useCallback(() => {
    onCloseRef.current();
  }, []);

  const sheetHeight = useSharedValue(DEFAULT_SHEET_HEIGHT);
  const translateY = useSharedValue(DEFAULT_SHEET_HEIGHT);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      if (reducedMotion) {
        translateY.set(0);
        backdropOpacity.set(withTiming(1, { duration: 180, easing: EASE_OUT }));
      } else {
        translateY.set(sheetHeight.get());
        backdropOpacity.set(withTiming(1, { duration: 220, easing: EASE_OUT }));
        translateY.set(
          withTiming(0, {
            duration: 300,
            easing: EASE_SHEET,
            reduceMotion: ReduceMotion.System,
          })
        );
      }
    } else if (mounted) {
      backdropOpacity.set(withTiming(0, { duration: 200, easing: EASE_OUT }));
      if (reducedMotion) {
        translateY.set(
          withTiming(0, { duration: 150 }, (finished) => {
            'worklet';
            if (finished) {
              scheduleOnRN(setMounted, false);
            }
          })
        );
      } else {
        translateY.set(
          withTiming(
            sheetHeight.get(),
            {
              duration: 240,
              easing: EASE_SHEET,
              reduceMotion: ReduceMotion.System,
            },
            (finished) => {
              'worklet';
              if (finished) {
                scheduleOnRN(setMounted, false);
              }
            }
          )
        );
      }
    }
  }, [visible, mounted, reducedMotion, sheetHeight, translateY, backdropOpacity]);

  const panGesture = useDismissPanGesture({
    onDismiss: requestClose,
    sheetHeight,
    translateY,
    backdropOpacity,
  });

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.get(),
  }));

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
    opacity: reducedMotion ? backdropOpacity.get() : 1,
  }));

  const onSheetLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const measured = event.nativeEvent.layout.height;
      if (measured > 0) {
        sheetHeight.set(measured);
      }
    },
    [sheetHeight]
  );

  return {
    mounted,
    panGesture,
    backdropStyle,
    sheetAnimatedStyle,
    onSheetLayout,
  };
}

type UseDismissPanGestureParams = {
  onDismiss: () => void;
  sheetHeight: SharedValue<number>;
  translateY: SharedValue<number>;
  backdropOpacity: SharedValue<number>;
};

/**
 * Builds the drag-to-dismiss pan gesture: follows the finger downwards (damped upwards)
 * and, past the distance or velocity threshold, slides the sheet out and calls
 * `onDismiss` on the JS thread; otherwise it springs back to the open position.
 *
 * `onDismiss` must be referentially stable (the caller passes a ref-backed callback),
 * because the gesture is memoized on it and rebuilding it would reattach the handler.
 */
function useDismissPanGesture({
  onDismiss,
  sheetHeight,
  translateY,
  backdropOpacity,
}: UseDismissPanGestureParams) {
  return useMemo(
    () =>
      Gesture.Pan()
        .onUpdate((event) => {
          'worklet';
          if (event.translationY > 0) {
            translateY.set(event.translationY);
            backdropOpacity.set(
              interpolate(event.translationY, [0, sheetHeight.get()], [1, 0])
            );
          } else {
            translateY.set(event.translationY * UPWARD_DRAG_DAMPING);
          }
        })
        .onEnd((event) => {
          'worklet';
          if (
            event.translationY > DISMISS_DISTANCE_THRESHOLD ||
            event.velocityY > DISMISS_VELOCITY_THRESHOLD
          ) {
            backdropOpacity.set(withTiming(0, { duration: 180, easing: EASE_OUT }));
            translateY.set(
              withSpring(
                sheetHeight.get(),
                {
                  duration: 260,
                  dampingRatio: 0.9,
                  overshootClamping: true,
                  velocity: event.velocityY,
                  reduceMotion: ReduceMotion.System,
                },
                (finished) => {
                  'worklet';
                  if (finished) {
                    scheduleOnRN(onDismiss);
                  }
                }
              )
            );
          } else {
            backdropOpacity.set(withTiming(1, { duration: 180, easing: EASE_OUT }));
            translateY.set(
              withSpring(0, {
                duration: 300,
                dampingRatio: 0.85,
                overshootClamping: true,
                velocity: event.velocityY,
                reduceMotion: ReduceMotion.System,
              })
            );
          }
        }),
    [onDismiss, sheetHeight, translateY, backdropOpacity]
  );
}
