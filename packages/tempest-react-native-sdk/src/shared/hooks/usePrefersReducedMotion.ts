import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Last reduced-motion value any mounted hook observed, shared by later
 * mounts so they start from the known preference instead of `false`.
 */
let lastKnownReducedMotion = false;
const listeners = new Set<(value: boolean) => void>();
let subscribed = false;

function publish(value: boolean): void {
  lastKnownReducedMotion = value;
  listeners.forEach((listener) => listener(value));
}

/**
 * Reports whether the OS asks for reduced motion and follows later changes.
 *
 * Built on `AccessibilityInfo` from React Native core (the iOS/Android
 * accessibility setting, and `prefers-reduced-motion` on react-native-web)
 * so UI primitives can respect it without importing Reanimated, which would
 * force every consumer's Jest setup to mock it.
 *
 * A single OS listener is registered once at module level and never removed:
 * `react-native-web` indexes listeners by function source text, so
 * unmounting one consumer would remove the listener for other mounted
 * consumers, and returns `undefined` when `matchMedia` is unavailable (where
 * calling `subscription.remove()` throws).
 *
 * The OS query is asynchronous, so the very first mount in the app starts
 * from `false` (an animation may run for a frame before stopping); every
 * later mount starts from the last value observed, cached at module level.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(lastKnownReducedMotion);

  useEffect(() => {
    listeners.add(setReduced);
    if (!subscribed) {
      subscribed = true;
      AccessibilityInfo.addEventListener('reduceMotionChanged', publish);
    }
    AccessibilityInfo.isReduceMotionEnabled()
      .then(publish)
      .catch(() => undefined);
    return () => {
      listeners.delete(setReduced);
    };
  }, []);

  return reduced;
}
