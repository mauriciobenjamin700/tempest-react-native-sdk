import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Whether this device can draw Liquid Glass right now, without crashing.
 *
 * Both `expo-glass-effect` checks are required: `isLiquidGlassAvailable()`
 * covers iOS < 26, an old Xcode and `UIDesignRequiresCompatibility`, and
 * `isGlassEffectAPIAvailable()` covers the iOS 26 betas that lack the API
 * (rendering a `GlassView` there crashes).
 *
 * @returns `true` on iOS 26+ builds with the glass API present.
 */
export function canRenderLiquidGlass(): boolean {
  return Platform.OS === 'ios' && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();
}

/**
 * Reports whether Liquid Glass should be drawn: the device supports it
 * ({@link canRenderLiquidGlass}) and the user has not turned on Reduce
 * Transparency, which `isLiquidGlassAvailable()` alone ignores. Follows later
 * changes of that accessibility setting.
 *
 * @returns `true` when a `GlassView` should be rendered.
 */
export function useLiquidGlass(): boolean {
  const [reduceTransparency, setReduceTransparency] = useState(false);
  const supported = canRenderLiquidGlass();

  useEffect(() => {
    if (!supported) {
      return undefined;
    }
    let active = true;
    const update = (value: boolean) => {
      if (active) {
        setReduceTransparency(value);
      }
    };
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then(update)
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', update);
    return () => {
      active = false;
      subscription.remove();
    };
  }, [supported]);

  return supported && !reduceTransparency;
}
