import { CartesianChart } from '../CartesianChart';
import type { LineChartProps } from '../types';

/**
 * LineChart drawn with `react-native-svg`, same props as the web SDK's
 * recharts wrapper (`data`, `index`, `categories`, `colors`, `height`,
 * `width`, `showLegend`, `showGrid`, `showTooltip`, `valueFormatter`,
 * `labels`, `yAxisWidth`, `yAxisFormatter`, `xAxisFormatter`,
 * `tooltipLabelFormatter`, `referenceLines`, `seriesStyle`, `loading`,
 * `emptyState`).
 *
 * Plots one monotone line per entry in `categories`; a missing value breaks the line, as recharts does without `connectNulls`.
 *
 * Platform divergences: `className` becomes `style`; the tooltip opens on tap
 * (touch screens have no hover) and every category is an accessible button
 * that reads its values; `yAxisWidth="auto"` estimates the label width
 * instead of measuring it; no animation on mount.
 *
 * @example
 * <LineChart data={sales} index="month" categories={['revenue', 'cost']} valueFormatter={(n) => `R$ ${n}`} />
 */
export function LineChart(props: LineChartProps) {
  return <CartesianChart {...props} kind="line" />;
}
