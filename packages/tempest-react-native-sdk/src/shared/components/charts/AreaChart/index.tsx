import { CartesianChart } from '../CartesianChart';
import type { AreaChartProps } from '../types';

/**
 * AreaChart drawn with `react-native-svg`, same props as the web SDK's
 * recharts wrapper (`data`, `index`, `categories`, `colors`, `height`,
 * `width`, `stack`, `showLegend`, `showGrid`, `showTooltip`,
 * `valueFormatter`, `labels`, `yAxisWidth`, `yAxisFormatter`,
 * `xAxisFormatter`, `tooltipLabelFormatter`, `referenceLines`,
 * `seriesStyle`, `loading`, `emptyState`).
 *
 * Plots one filled area (30% opacity) per entry in `categories`; with `stack` each area sits on top of the previous one.
 *
 * Platform divergences: `className` becomes `style`; the tooltip opens on tap
 * (touch screens have no hover) and every category is an accessible button
 * that reads its values; `yAxisWidth="auto"` estimates the label width
 * instead of measuring it; no animation on mount.
 *
 * @example
 * <AreaChart data={sales} index="month" categories={['revenue', 'cost']} valueFormatter={(n) => `R$ ${n}`} />
 */
export function AreaChart(props: AreaChartProps) {
  return <CartesianChart {...props} kind="area" />;
}
