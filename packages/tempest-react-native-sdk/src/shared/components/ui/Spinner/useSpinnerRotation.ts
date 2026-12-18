import { useEffect, useState } from 'react';
import { Animated, Easing, Platform } from 'react-native';

import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';

const TURN_DURATION_MS = 700;
const REDUCED_TURN_DURATION_MS = 2000;

/**
 * Spins the `Spinner` ring one turn every 700 ms, like the web SDK's
 * `tempest-spinner` keyframes.
 *
 * Uses React Native core `Animated` (native driver off web) instead of
 * Reanimated so the UI barrel imports nothing that needs a Jest mock. Under
 * reduced motion the ring keeps turning but slows to one turn every 2 s,
 * matching the web SDK's `prefers-reduced-motion` rule: it is the only signal
 * that work is in progress, and a frozen ring reads as a hung screen. The
 * preference resolves asynchronously, so the first frames may use the
 * normal speed before the loop restarts slower.
 */
export function useSpinnerRotation() {
  const reducedMotion = usePrefersReducedMotion();
  const duration = reducedMotion ? REDUCED_TURN_DURATION_MS : TURN_DURATION_MS;
  const [rotation] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      })
    );
    loop.start();
    return () => loop.stop();
  }, [rotation, duration]);

  return {
    transform: [
      {
        rotate: rotation.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', '360deg'],
        }),
      },
    ],
  };
}
