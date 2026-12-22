import { useState } from 'react';
import { Pressable } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';

import { ChartFrame } from '../ChartFrame';
import { ChartTooltip, type ChartTooltipContent } from '../ChartFrame/tooltip';
import { bands, cellValue, estimateAxisWidth, linearY, niceTicks, valueDomain } from '../geometry';
import { useChartChrome, useChartColors } from '../palette';
import { type AreaChartProps, type ChartCategoryValue, seriesName } from '../types';
import { CartesianAxes } from './axes';
import { Bars, Lines } from './marks';
import { ReferenceLines } from './referenceLines';

/** Which mark a {@link CartesianChart} draws. */
export type CartesianKind = 'bar' | 'line' | 'area';

const TOP = 8;
const RIGHT = 8;
const BOTTOM = 24;

/**
 * Shared body of `BarChart`, `LineChart` and `AreaChart`: scales, axes, grid,
 * reference lines, per-series stroke styles, loading/empty states, legend and
 * the tap-to-inspect tooltip, drawn with `react-native-svg`.
 */
export function CartesianChart({
  kind,
  data,
  index,
  categories,
  colors,
  height = 300,
  width,
  stack = false,
  showLegend = true,
  showGrid = true,
  showTooltip = true,
  valueFormatter,
  labels,
  yAxisWidth = 'auto',
  yAxisFormatter,
  xAxisFormatter,
  tooltipLabelFormatter,
  referenceLines,
  seriesStyle,
  loading = false,
  emptyState,
  style,
}: AreaChartProps & { kind: CartesianKind }) {
  const palette = useChartColors(colors);
  const chrome = useChartChrome();
  const [selected, setSelected] = useState<number | null>(null);
  const format = valueFormatter ?? String;
  const tickLabel = yAxisFormatter ?? valueFormatter ?? String;
  const [lo, hi] = valueDomain(data, categories, stack, referenceLines);
  const ticks = niceTicks(lo, hi);
  const domain: [number, number] = [ticks[0], ticks[ticks.length - 1]];
  const axisWidth = yAxisWidth === 'auto' ? estimateAxisWidth(ticks.map(tickLabel)) : yAxisWidth;
  const rawCategories: ChartCategoryValue[] = data.map((row) => row[index] ?? '');
  const rowLabels = rawCategories.map((raw) => (xAxisFormatter ? xAxisFormatter(raw) : String(raw)));
  const tooltipHeader = (rowIndex: number): string => {
    const raw = rawCategories[rowIndex];
    if (tooltipLabelFormatter) return tooltipLabelFormatter(raw);
    if (xAxisFormatter) return xAxisFormatter(raw);
    return String(raw);
  };
  const describe = (rowIndex: number) =>
    categories.map((category, s) => {
      const value = cellValue(data[rowIndex], category);
      return {
        key: category,
        label: seriesName(labels, category),
        color: palette[s % palette.length],
        value: value === null ? '—' : format(value),
      };
    });

  return (
    <ChartFrame
      width={width}
      height={height}
      style={style}
      loading={loading}
      empty={data.length === 0}
      emptyState={emptyState}
      legend={
        showLegend
          ? categories.map((category, s) => ({
              key: category,
              label: seriesName(labels, category),
              color: palette[s % palette.length],
              dashed: kind !== 'bar' && Boolean(seriesStyle?.[category]?.dashed),
            }))
          : undefined
      }>
      {(resolved) => {
        const box = { left: axisWidth, top: TOP, width: Math.max(1, resolved - axisWidth - RIGHT), height: Math.max(1, height - TOP - BOTTOM) };
        const y = linearY(domain, box);
        const { width: band, centers } = bands(data.length, box);
        const active = selected !== null && selected < data.length ? selected : null;
        const tooltip: ChartTooltipContent | null =
          showTooltip && active !== null
            ? { title: tooltipHeader(active), x: centers[active], rows: describe(active) }
            : null;
        const ctx = { data, categories, palette, centers, band, y, stack, seriesStyle };
        return (
          <>
            <Svg width={resolved} height={height}>
              {active !== null && kind === 'bar' ? (
                <Rect x={centers[active] - band / 2} y={box.top} width={band} height={box.height} fill={chrome.grid} />
              ) : null}
              <CartesianAxes
                box={box}
                ticks={ticks}
                y={y}
                centers={centers}
                labels={rowLabels}
                tickLabel={tickLabel}
                showGrid={showGrid}
                chrome={chrome}
              />
              {kind === 'bar' ? <Bars {...ctx} /> : <Lines {...ctx} filled={kind === 'area'} />}
              <ReferenceLines lines={referenceLines} box={box} y={y} axisColor={chrome.axis} />
              {active !== null && kind !== 'bar' ? (
                <Line x1={centers[active]} x2={centers[active]} y1={box.top} y2={box.top + box.height} stroke={chrome.axis} />
              ) : null}
            </Svg>
            {centers.map((center, rowIndex) => (
              <Pressable
                key={`band-${rowIndex}`}
                testID={`chart-band-${rowIndex}`}
                accessibilityRole="button"
                accessibilityLabel={`${rowLabels[rowIndex]}: ${describe(rowIndex).map((row) => `${row.label} ${row.value}`).join(', ')}`}
                accessibilityState={{ selected: active === rowIndex }}
                disabled={!showTooltip}
                onPress={() => setSelected(active === rowIndex ? null : rowIndex)}
                style={{ position: 'absolute', left: center - band / 2, top: box.top, width: band, height: box.height }}
              />
            ))}
            <ChartTooltip content={tooltip} width={resolved} />
          </>
        );
      }}
    </ChartFrame>
  );
}
