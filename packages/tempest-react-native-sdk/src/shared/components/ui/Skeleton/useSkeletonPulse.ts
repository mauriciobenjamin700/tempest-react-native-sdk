import { useEffect, useState } from 'react';
import { Animated, Easing, Platform } from 'react-native';

import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';

const HALF_CYCLE_MS = 700;
const DIM_OPACITY = 0.45;

/**
 * Pulses the `Skeleton` opacity between 1 and 0.45 over a 1.4 s cycle, the
 * same period as the web SDK's shimmer.
 *
 * A pulse replaces the web gradient sweep because React Native has no
 * `linear-gradient` background without an extra dependency, and core
 * `Animated` replaces Reanimated so the UI barrel imports nothing that needs
 * a Jest mock. Under reduced motion the loop never starts and the block stays
 * at full opacity, like the web SDK's static `prefers-reduced-motion` rule.
 */
export function useSkeletonPulse() {
  const reducedMotion = usePrefersReducedMotion();
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reducedMotion) {
      opacity.setValue(1);
      return;
    }
    const options = {
      duration: HALF_CYCLE_MS,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: Platform.OS !== 'web',
    };
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { ...options, toValue: DIM_OPACITY }),
        Animated.timing(opacity, { ...options, toValue: 1 }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reducedMotion, opacity]);

  return { opacity };
}
