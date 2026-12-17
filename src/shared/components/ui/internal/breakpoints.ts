import { useSyncExternalStore } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

/**
 * Breakpoint keys, the same as the web SDK `Breakpoint` (`--tempest-bp-*`).
 */
export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

/**
 * Minimum width, in density-independent pixels, of each breakpoint. Ported
 * from the web SDK's `BREAKPOINTS` so a layout switches at the same widths on
 * react-native-web and in the browser build.
 */
export const BREAKPOINTS: Record<Breakpoint, number> = {
  xs: 480,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};

const ORDER: readonly Breakpoint[] = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];

/**
 * Viewport snapshot returned by {@link useViewportBreakpoint}, the shape of
 * the web SDK `BreakpointHelpers`.
 */
export type ViewportBreakpoint = {
  current: Breakpoint;
  width: number;
  above: (bp: Breakpoint) => boolean;
  below: (bp: Breakpoint) => boolean;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
};

/**
 * Largest breakpoint whose minimum width `width` reaches; `xs` below 480 too,
 * as on the web.
 *
 * @param width - Window width.
 * @returns The current breakpoint key.
 */
export function breakpointForWidth(width: number): Breakpoint {
  let current: Breakpoint = 'xs';
  for (const key of ORDER) {
    if (width >= BREAKPOINTS[key]) {
      current = key;
    }
  }
  return current;
}

/**
 * Builds the breakpoint helpers for a given window width.
 *
 * @param width - Window width in dp.
 * @returns The same flags and helpers as the web `useBreakpoint`.
 */
export function viewportBreakpoint(width: number): ViewportBreakpoint {
  const above = (bp: Breakpoint): boolean => width >= BREAKPOINTS[bp];
  const below = (bp: Breakpoint): boolean => width < BREAKPOINTS[bp];
  return {
    current: breakpointForWidth(width),
    width,
    above,
    below,
    isMobile: below('md'),
    isTablet: above('md') && below('lg'),
    isDesktop: above('lg'),
  };
}

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * Internal port of the web `useBreakpoint`, driven by `useWindowDimensions`
 * (which follows rotation, split screen and browser resizes). Kept internal
 * so the public `useBreakpoint` hook can land with the hooks port without a
 * name clash.
 *
 * On web SSR and the initial hydration pass, width is `0` (`xs`) so server
 * and client match before updating to the real window width. Native is
 * unaffected.
 *
 * @returns Breakpoint helpers for the current window width.
 */
export function useViewportBreakpoint(): ViewportBreakpoint {
  const { width } = useWindowDimensions();
  const hydrated = useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);
  return viewportBreakpoint(Platform.OS === 'web' && !hydrated ? 0 : width);
}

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
