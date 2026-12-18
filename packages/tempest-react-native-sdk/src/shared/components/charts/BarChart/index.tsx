import { CartesianChart } from '../CartesianChart';
import type { CartesianAxisChartProps } from '../types';

/**
 * BarChart drawn with `react-native-svg`, same props as the web SDK's
 * recharts wrapper (`data`, `index`, `categories`, `colors`, `height`,
 * `width`, `stack`, `showLegend`, `showGrid`, `showTooltip`,
 * `valueFormatter`, `labels`, `yAxisWidth`, `yAxisFormatter`).
 *
 * Plots one bar series per entry in `categories`, grouped side by side or stacked with `stack`.
 *
 * Platform divergences: `className` becomes `style`; the tooltip opens on tap
 * (touch screens have no hover) and every category is an accessible button
 * that reads its values; `yAxisWidth="auto"` estimates the label width
 * instead of measuring it; no animation on mount.
 *
 * @example
 * <BarChart data={sales} index="month" categories={['revenue', 'cost']} valueFormatter={(n) => `R$ ${n}`} />
 */
export function BarChart(props: CartesianAxisChartProps) {
  return <CartesianChart {...props} kind="bar" />;
}
