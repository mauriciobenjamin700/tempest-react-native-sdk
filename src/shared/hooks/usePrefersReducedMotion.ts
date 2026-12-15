import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Last reduced-motion value any mounted hook observed, shared by later
 * mounts so they start from the known preference instead of `false`.
 */
let lastKnownReducedMotion = false;

/**
 * Reports whether the OS asks for reduced motion and follows later changes.
 *
 * Built on `AccessibilityInfo` from React Native core (the iOS/Android
 * accessibility setting, and `prefers-reduced-motion` on react-native-web)
 * so UI primitives can respect it without importing Reanimated, which would
 * force every consumer's Jest setup to mock it.
 *
 * The OS query is asynchronous, so the very first mount in the app starts
 * from `false` (an animation may run for a frame before stopping); every
 * later mount starts from the last value observed, cached at module level.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(lastKnownReducedMotion);

  useEffect(() => {
    let active = true;
    const update = (value: boolean) => {
      lastKnownReducedMotion = value;
      if (active) {
        setReduced(value);
      }
    };
    AccessibilityInfo.isReduceMotionEnabled()
      .then(update)
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      update
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
