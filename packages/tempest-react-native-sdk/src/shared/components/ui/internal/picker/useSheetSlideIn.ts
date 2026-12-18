import { useEffect, useState } from 'react';
import { Animated, Easing, useWindowDimensions } from 'react-native';

import { usePrefersReducedMotion } from '../../../../hooks/usePrefersReducedMotion';

const SLIDE_IN_MS = 220;

/**
 * Slides the native picker sheet up from below the screen each time it opens,
 * while its `Modal` only fades, so the backdrop no longer slides up with it.
 *
 * Core `Animated` instead of Reanimated keeps the UI barrel free of anything
 * that needs a Jest mock. Under reduced motion the sheet appears in place.
 *
 * @param active - `true` while the native sheet is shown.
 * @returns The `translateY` value to apply to the sheet.
 */
export function useSheetSlideIn(active: boolean): Animated.Value {
  const reducedMotion = usePrefersReducedMotion();
  const { height } = useWindowDimensions();
  const [translateY] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!active || reducedMotion) {
      translateY.setValue(0);
      return;
    }
    translateY.setValue(height);
    const animation = Animated.timing(translateY, {
      toValue: 0,
      duration: SLIDE_IN_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [active, reducedMotion, height, translateY]);

  return translateY;
}
