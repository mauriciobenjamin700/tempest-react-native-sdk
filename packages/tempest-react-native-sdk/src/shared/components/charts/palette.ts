import { useTheme } from '../../hooks/useTheme';

/**
 * Fallback palette: six visually distinct colors (blue, green, amber, violet,
 * pink, cyan) in cycle order. Same values as the web SDK, which uses them when
 * its `--tempest-chart-*` CSS tokens are absent; React Native has no CSS
 * tokens, so here they are the default series colors on every platform.
 */
export const DEFAULT_CHART_COLORS: string[] = [
  '#2563eb',
  '#16a34a',
  '#f59e0b',
  '#7c3aed',
  '#ec4899',
  '#06b6d4',
];

/**
 * Series colors for a chart: the caller's `colors` when given, otherwise
 * {@link DEFAULT_CHART_COLORS}.
 *
 * Platform divergence: the web hook takes an `element` to resolve scoped CSS
 * tokens against; there is no such thing in React Native, so only `explicit`
 * is accepted. An empty array falls back to the defaults, since cycling over
 * zero colors would paint nothing.
 *
 * @param explicit - Colors passed by the caller.
 * @returns Colors in cycle order.
 */
export function useChartColors(explicit?: string[]): string[] {
  return explicit && explicit.length > 0 ? explicit : DEFAULT_CHART_COLORS;
}

/** Resolved colors for the non-series parts of a chart: grid lines and axes. */
export type ChartChrome = {
  /** Grid line color (theme `border`). */
  grid: string;
  /** Axis line and tick label color (theme `textMuted`). */
  axis: string;
};

/**
 * Theme-aware grid and axis colors, read from the active theme so a chart
 * follows light/dark mode. Platform divergence: the web hook reads CSS tokens
 * from an element; here the colors come from `useTheme()`.
 *
 * @returns The grid and axis colors.
 */
export function useChartChrome(): ChartChrome {
  const theme = useTheme();
  return { grid: theme.colors.border, axis: theme.colors.textMuted };
}
