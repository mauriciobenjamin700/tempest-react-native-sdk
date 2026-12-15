import { useEffect, useState } from 'react';
import { Animated, Easing, Platform } from 'react-native';

const TURN_DURATION_MS = 700;

/**
 * Spins the `Spinner` ring one turn every 700 ms, like the web SDK's
 * `tempest-spinner` keyframes.
 *
 * Uses React Native core `Animated` (native driver off web) instead of
 * Reanimated so the UI barrel imports nothing that needs a Jest mock. The
 * rotation deliberately ignores reduced motion: it is the only signal that
 * work is in progress, and the web SDK keeps it under
 * `prefers-reduced-motion` too, since a frozen ring reads as a hung screen.
 */
export function useSpinnerRotation() {
  const [rotation] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: TURN_DURATION_MS,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      })
    );
    loop.start();
    return () => loop.stop();
  }, [rotation]);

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
