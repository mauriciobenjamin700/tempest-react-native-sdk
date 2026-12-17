import type { ReactNode } from 'react';

import {
  type Breakpoint,
  useViewportBreakpoint,
  type ViewportBreakpoint,
} from '../internal/breakpoints';

/**
 * Props of {@link Show}. Same API as the web SDK; the breakpoints are the web
 * ones (`xs` 480, `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536) read
 * from the window width in dp.
 */
export type ShowProps = {
  /** Render children only when the window width is `>=` this breakpoint. */
  above?: Breakpoint;
  /** Render children only when the window width is `<` this breakpoint. */
  below?: Breakpoint;
  /** Render only on specific breakpoints. Wins over `above`/`below` when set. */
  only?: Breakpoint | Breakpoint[];
  children: ReactNode;
};

/**
 * Props of {@link Hide}. Same API as the web SDK.
 */
export type HideProps = ShowProps;

/**
 * Applies the web `Show` rules: `only` wins, otherwise `above` and `below`
 * must both hold.
 *
 * @param bp - Current viewport breakpoint.
 * @param conditions - The `above`, `below` and `only` props.
 * @returns Whether the children should render.
 */
function shouldRender(
  bp: ViewportBreakpoint,
  { above, below, only }: Omit<ShowProps, 'children'>
): boolean {
  if (only) {
    const list = Array.isArray(only) ? only : [only];
    return list.includes(bp.current);
  }
  if (above && !bp.above(above)) return false;
  if (below && !bp.below(below)) return false;
  return true;
}

/**
 * Renders children only when the window matches the breakpoint condition.
 * Built on `useWindowDimensions`, so it follows rotation, split screen and
 * browser resizes. On web SSR and the initial hydration pass the width starts
 * at `0` (`xs`) so server and client match before updating to the real window
 * width; on native the real width is known on the first render.
 *
 * @example
 * <Show above="md"><Sidebar items={items} /></Show>
 */
export function Show({ children, ...condition }: ShowProps): ReactNode {
  const bp = useViewportBreakpoint();
  return shouldRender(bp, condition) ? children : null;
}

/**
 * Inverse of {@link Show}: hides children when the condition matches.
 *
 * @example
 * <Hide above="md"><AppTabs ... /></Hide>
 */
export function Hide({ children, ...condition }: HideProps): ReactNode {
  const bp = useViewportBreakpoint();
  return shouldRender(bp, condition) ? null : children;
}
