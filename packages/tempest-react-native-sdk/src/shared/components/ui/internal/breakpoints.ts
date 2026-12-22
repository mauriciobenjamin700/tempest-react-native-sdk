import { type BreakpointHelpers, useBreakpoint } from '../../../hooks/useBreakpoint';

export {
  type Breakpoint,
  BREAKPOINTS,
  breakpointForWidth,
  viewportBreakpoint,
} from '../../../hooks/useBreakpoint';

/** The {@link BreakpointHelpers} the layout components read. */
export type ViewportBreakpoint = BreakpointHelpers;

/**
 * The public `useBreakpoint` of `/hooks`, under the name the layout
 * components import: one implementation, so `Show`/`Hide`/`Stack`/`Grid` and
 * an app's own breakpoint checks switch at the same width.
 */
export const useViewportBreakpoint = useBreakpoint;

/**
 * Value that is either the same everywhere or overridden per device shape,
 * as in the web SDK: `mobile` is the base, `tablet` / `desktop` cascade up.
 */
export type ResponsiveValue<T> = T | { mobile?: T; tablet?: T; desktop?: T };

type DeviceShape = 'mobile' | 'tablet' | 'desktop';

/**
 * Tells a per-device object (`{ mobile, tablet, desktop }`) from a plain value.
 *
 * @param value - Plain or per-device value.
 * @returns `true` when `value` has at least one device key.
 */
function isResponsiveObject<T>(
  value: ResponsiveValue<T>
): value is { mobile?: T; tablet?: T; desktop?: T } {
  return (
    typeof value === 'object' &&
    value !== null &&
    ('mobile' in value || 'tablet' in value || 'desktop' in value)
  );
}

/**
 * Resolves a {@link ResponsiveValue} for a device shape with the web SDK
 * fallback order.
 *
 * @param value - Plain or per-device value.
 * @param device - Current device shape.
 * @returns The value for that shape, or `undefined`.
 */
export function pickResponsive<T>(
  value: ResponsiveValue<T> | undefined,
  device: DeviceShape
): T | undefined {
  if (value === undefined) return undefined;
  if (!isResponsiveObject(value)) return value;
  if (device === 'desktop') return value.desktop ?? value.tablet ?? value.mobile;
  if (device === 'tablet') return value.tablet ?? value.mobile ?? value.desktop;
  return value.mobile ?? value.tablet ?? value.desktop;
}

/**
 * Device shape of a breakpoint snapshot.
 *
 * @param bp - Breakpoint helpers.
 * @returns `mobile`, `tablet` or `desktop`.
 */
export function deviceShape(bp: ViewportBreakpoint): DeviceShape {
  if (bp.isMobile) return 'mobile';
  if (bp.isTablet) return 'tablet';
  return 'desktop';
}
