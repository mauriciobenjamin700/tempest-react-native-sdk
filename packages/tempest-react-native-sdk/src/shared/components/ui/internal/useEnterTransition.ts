import { useEffect, useState } from 'react';
import { Animated, Easing, Platform } from 'react-native';

import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';

/** Duration of the SDK overlay entrance, in ms. */
export const ENTER_TRANSITION_MS = 220;

/**
 * Drives the entrance of an overlay (drawer panel, toast) with React Native
 * `Animated`: `progress` goes from `0` to `1` each time `active` turns on.
 *
 * Respects the OS reduced-motion setting through
 * {@link usePrefersReducedMotion}: with it on, `progress` jumps straight to
 * `1` and nothing moves. Only the entrance is animated; the overlay unmounts
 * at once on close, so a dismissed toast or drawer never lingers on screen
 * while the next state is already rendered.
 *
 * The native driver is used on Android/iOS; react-native-web has no native
 * animated module and would warn, so it animates on the JS side there.
 *
 * @param active - Whether the overlay is shown.
 * @returns The animated progress and whether motion is reduced.
 */
export function useEnterTransition(active: boolean): {
  progress: Animated.Value;
  reduced: boolean;
} {
  const reduced = usePrefersReducedMotion();
  const [progress] = useState(() => new Animated.Value(reduced ? 1 : 0));

  useEffect(() => {
    if (!active) {
      progress.setValue(0);
      return;
    }
    if (reduced) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: ENTER_TRANSITION_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [active, reduced, progress]);

  return { progress, reduced };
}
