import { useSyncExternalStore } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

/** Breakpoint keys, the same as the web SDK's (`--tempest-bp-*`). */
export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

/**
 * Minimum width (dp) of each breakpoint. Ported from the web SDK's
 * `BREAKPOINTS`, so a layout switches at the same widths on react-native-web
 * and in the browser build.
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

/** Value returned by {@link useBreakpoint}, the shape of the web SDK `BreakpointHelpers`. */
export interface BreakpointHelpers {
  /** Largest breakpoint whose min-width is matched (`xs` below 640). */
  current: Breakpoint;
  /** Window width in dp. */
  width: number;
  /** Whether the width is `>=` the breakpoint. */
  above: (bp: Breakpoint) => boolean;
  /** Whether the width is `<` the breakpoint. */
  below: (bp: Breakpoint) => boolean;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
}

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
    if (width >= BREAKPOINTS[key]) current = key;
  }
  return current;
}

/**
 * Builds the breakpoint helpers for a given window width.
 *
 * @param width - Window width in dp.
 * @returns The same flags and helpers as the web `useBreakpoint`.
 */
export function viewportBreakpoint(width: number): BreakpointHelpers {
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
 * Reactive breakpoint of the window width.
 *
 * Same keys, thresholds and helpers as the web SDK's `useBreakpoint`, read
 * from `useWindowDimensions` (dp instead of CSS px, and it follows rotation,
 * split screen and browser resizes), so a phone is `isMobile`, a tablet in
 * portrait `isTablet` and a large tablet in landscape or a desktop browser
 * `isDesktop`. It is also what `Show`, `Hide`, `Stack`, `Grid` and `AppShell`
 * read, so a hand-written check and those components switch together.
 *
 * On web SSR and the initial hydration pass the width is `0` (`xs`), so the
 * server and the client render the same markup before the real width lands.
 * Android and iOS are unaffected.
 *
 * @returns The current breakpoint, the width and the helpers.
 */
export function useBreakpoint(): BreakpointHelpers {
  const { width } = useWindowDimensions();
  const hydrated = useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);
  return viewportBreakpoint(Platform.OS === 'web' && !hydrated ? 0 : width);
}
