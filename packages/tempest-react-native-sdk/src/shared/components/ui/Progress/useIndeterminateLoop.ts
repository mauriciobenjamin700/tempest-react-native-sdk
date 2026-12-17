import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  type LayoutChangeEvent,
  Platform,
} from 'react-native';

import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';

const LOOP_DURATION_MS = 1400;
const FILL_FRACTION = 0.3;
const END_TRAVEL = FILL_FRACTION * 3.6;

/**
 * Drives the indeterminate sweep of `Progress`: a 30% wide fill that travels
 * from just off the left edge to past the right edge, like the web SDK's
 * `tempest-progress-loop` keyframes (-100% to 360% of the fill width).
 *
 * Uses React Native core `Animated` (native driver off web) instead of
 * Reanimated so the UI barrel imports nothing that needs a Jest mock. The
 * track width is measured with `onLayout` because native transforms do not
 * accept percentages. Under reduced motion the loop never starts and
 * `reducedMotion` lets the caller render the web SDK's static fallback.
 */
export function useIndeterminateLoop(active: boolean) {
  const reducedMotion = usePrefersReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const [progress] = useState(() => new Animated.Value(0));
  const running = active && !reducedMotion;

  useEffect(() => {
    if (!running) {
      progress.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: LOOP_DURATION_MS,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: Platform.OS !== 'web',
      })
    );
    loop.start();
    return () => loop.stop();
  }, [running, progress]);

  const loopStyle = {
    transform: [
      {
        translateX: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [-FILL_FRACTION * trackWidth, END_TRAVEL * trackWidth],
        }),
      },
    ],
  };

  const onTrackLayout = (event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
  };

  return { reducedMotion, loopStyle, onTrackLayout, fillFraction: FILL_FRACTION };
}
