import { useWindowDimensions } from 'react-native';

/** Breakpoint keys, the same as the web SDK's. */
export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

/** Minimum width (dp) of each breakpoint, the same values as the web SDK's. */
export const BREAKPOINTS: Record<Breakpoint, number> = {
  xs: 480,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};

const ORDER: readonly Breakpoint[] = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];

/** Value returned by {@link useBreakpoint}. */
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

function resolveCurrent(width: number): Breakpoint {
  let current: Breakpoint = 'xs';
  for (const key of ORDER) {
    if (width >= BREAKPOINTS[key]) current = key;
  }
  return current;
}

/**
 * Reactive breakpoint of the window width.
 *
 * Same keys, thresholds and helpers as the web SDK's `useBreakpoint`, read
 * from `useWindowDimensions` (dp instead of CSS px), so a phone is
 * `isMobile`, a tablet in portrait `isTablet` and a large tablet in landscape
 * or a desktop browser `isDesktop`.
 *
 * @returns The current breakpoint, the width and the helpers.
 */
export function useBreakpoint(): BreakpointHelpers {
  const { width } = useWindowDimensions();
  const above = (bp: Breakpoint) => width >= BREAKPOINTS[bp];
  const below = (bp: Breakpoint) => width < BREAKPOINTS[bp];

  return {
    current: resolveCurrent(width),
    width,
    above,
    below,
    isMobile: below('md'),
    isTablet: above('md') && below('lg'),
    isDesktop: above('lg'),
  };
}
