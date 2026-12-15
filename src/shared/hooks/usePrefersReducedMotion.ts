import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Reports whether the OS asks for reduced motion and follows later changes.
 *
 * Built on `AccessibilityInfo` from React Native core (the iOS/Android
 * accessibility setting, and `prefers-reduced-motion` on react-native-web)
 * so UI primitives can respect it without importing Reanimated, which would
 * force every consumer's Jest setup to mock it. Starts as `false` until the
 * asynchronous query resolves.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) {
          setReduced(value);
        }
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduced
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
