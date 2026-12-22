import { useLayoutEffect, useRef, useState } from 'react';

import { usePrefersReducedMotion } from '../../../shared/hooks/usePrefersReducedMotion';
import { interpolateCoordinate, interpolateHeading } from '../live-route-view';
import type { Coordinate } from '../types';

/** Position and heading the vehicle glyph is drawn with on one frame. */
export interface VehicleFrame {
  /** Drawn coordinate. */
  position: Coordinate;
  /** Drawn heading in degrees, or `null` for the plain dot. */
  heading: number | null;
}

/**
 * Glide the vehicle from where it is drawn to its new position over `durationMs`.
 *
 * Ported from tempest-react-sdk's `useVehicleGlide` (`src/geo/live-route-glyphs.tsx`)
 * so `animationMs` behaves the same on both platforms. The animation runs in
 * geographic space, not in pixels, so a drag or a follow pan during the glide keeps
 * the vehicle on the road. It is driven by `requestAnimationFrame` on the JS thread
 * with a cubic ease-out, which keeps `react-native-reanimated` an optional peer.
 * With the OS reduce-motion setting on, a non-positive duration or no
 * `requestAnimationFrame`, the vehicle jumps inside a layout effect, so the old
 * position is never painted. A glide cut short by a newer fix starts the next one
 * from where it stopped.
 *
 * @param target - Latest reported position and heading.
 * @param durationMs - Glide duration in milliseconds; `0` jumps.
 * @returns The frame to draw now.
 */
export function useVehicleGlide(target: VehicleFrame, durationMs: number): VehicleFrame {
  const reducedMotion = usePrefersReducedMotion();
  const [shown, setShown] = useState<VehicleFrame>(target);
  const drawn = useRef<VehicleFrame>(target);
  const { latitude, longitude } = target.position;
  const heading = target.heading;

  useLayoutEffect(() => {
    const to: VehicleFrame = { position: { latitude, longitude }, heading };
    const from = drawn.current;
    if (
      from.position.latitude === latitude &&
      from.position.longitude === longitude &&
      from.heading === heading
    ) {
      return undefined;
    }
    const show = (frame: VehicleFrame): void => {
      drawn.current = frame;
      setShown(frame);
    };
    if (durationMs <= 0 || reducedMotion || typeof requestAnimationFrame !== 'function') {
      show(to);
      return undefined;
    }
    let handle = 0;
    let start: number | null = null;
    const step = (now: number): void => {
      if (start === null) start = now;
      const t = Math.min(1, (now - start) / durationMs);
      if (t >= 1) {
        show(to);
        return;
      }
      const eased = 1 - (1 - t) ** 3;
      show({
        position: interpolateCoordinate(from.position, to.position, eased),
        heading:
          from.heading !== null && to.heading !== null
            ? interpolateHeading(from.heading, to.heading, eased)
            : to.heading,
      });
      handle = requestAnimationFrame(step);
    };
    handle = requestAnimationFrame(step);
    return () => cancelAnimationFrame(handle);
  }, [latitude, longitude, heading, durationMs, reducedMotion]);

  return shown;
}
