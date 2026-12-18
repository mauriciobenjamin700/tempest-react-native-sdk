import type { StyleProp, ViewStyle } from 'react-native';

/**
 * Tabular data consumed by every chart: an array of rows, where each row maps a
 * column key to a string (label) or number (value). Same shape as the web SDK.
 */
export type ChartData = Record<string, string | number>[];

/**
 * Shared props for the cartesian chart family (Area, Bar, Line). Same names
 * and defaults as the web SDK.
 *
 * Platform divergences: `className` is replaced by `style`; the tooltip is
 * opened by tapping a category (there is no hover on touch screens) and closed
 * by tapping it again.
 */
export type CartesianChartProps = {
  /** Rows of data to plot. */
  data: ChartData;
  /** Row key used for the category (x) axis. */
  index: string;
  /** Row keys to plot, one series each. */
  categories: string[];
  /** Series colors, cycled per category. Defaults to {@link DEFAULT_CHART_COLORS}. */
  colors?: string[];
  /** Chart height in pixels. Defaults to 300. */
  height?: number;
  /** Fixed chart width in pixels. Omitted, the chart fills its parent's width. */
  width?: number;
  /** Stack all series instead of grouping them. */
  stack?: boolean;
  /** Render the legend. Defaults to true. */
  showLegend?: boolean;
  /** Render the grid lines. Defaults to true. */
  showGrid?: boolean;
  /** Show the values of a tapped category. Defaults to true. */
  showTooltip?: boolean;
  /** Format numeric values for tooltip/axis display. */
  valueFormatter?: (value: number) => string;
  /** Display name per series, keyed by the entry in `categories`. */
  labels?: Record<string, string>;
  /** Style of the chart wrapper (replaces the web `className`). */
  style?: StyleProp<ViewStyle>;
};

/** Props for the value axis of the cartesian charts. */
export type ValueAxisProps = {
  /**
   * Width of the value (Y) axis in pixels, or `"auto"` (default) to fit the
   * widest tick label. On native `"auto"` is an estimate from the label length,
   * since text cannot be measured synchronously.
   */
  yAxisWidth?: number | 'auto';
  /** Format the value-axis tick labels only. Defaults to `valueFormatter`. */
  yAxisFormatter?: (value: number) => string;
};

/** Props for the cartesian charts: {@link CartesianChartProps} plus the value axis. */
export type CartesianAxisChartProps = CartesianChartProps & ValueAxisProps;

/**
 * Props for {@link PieChart}. Same as the web SDK; `className` becomes `style`
 * and the tooltip opens by tapping a slice or its legend entry.
 */
export type PieChartProps = {
  /** Rows of data to plot, one slice each. */
  data: ChartData;
  /** Row key holding the numeric slice value. */
  category: string;
  /** Row key holding the slice name/label. */
  index: string;
  /** Slice colors, cycled per slice. Defaults to {@link DEFAULT_CHART_COLORS}. */
  colors?: string[];
  /** Chart height in pixels. Defaults to 300. */
  height?: number;
  /** Fixed chart width in pixels. Omitted, the chart fills its parent's width. */
  width?: number;
  /** Render as a donut instead of a full pie. */
  donut?: boolean;
  /** Render the legend. Defaults to true. */
  showLegend?: boolean;
  /** Show the value of a tapped slice. Defaults to true. */
  showTooltip?: boolean;
  /** Format numeric values for tooltip display. */
  valueFormatter?: (value: number) => string;
  /** Style of the chart wrapper (replaces the web `className`). */
  style?: StyleProp<ViewStyle>;
};

/**
 * Display name of one series: its entry in `labels`, or the key itself.
 *
 * @param labels - The `labels` prop, if any.
 * @param category - The series' data key.
 * @returns The text the legend and the tooltip show for the series.
 */
export function seriesName(labels: Record<string, string> | undefined, category: string): string {
  return labels?.[category] ?? category;
}
