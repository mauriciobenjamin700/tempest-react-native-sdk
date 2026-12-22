import { useState } from 'react';
import Svg, { G, Path } from 'react-native-svg';

import { svgPressProps } from '../../ui/internal/svgProps';

import { ChartFrame } from '../ChartFrame';
import { ChartTooltip } from '../ChartFrame/tooltip';
import { cellValue, pieSlices } from '../geometry';
import { useChartColors } from '../palette';
import type { PieChartProps } from '../types';

/**
 * PieChart drawn with `react-native-svg`, same props as the web SDK's recharts
 * wrapper (`data`, `category`, `index`, `colors`, `height`, `width`, `donut`,
 * `showLegend`, `showTooltip`, `valueFormatter`).
 *
 * One slice per row, clockwise from 12 o'clock, outer radius 80% of the
 * available half-size and, with `donut`, an inner radius of 60% of that (the
 * web `innerRadius="60%"`/`outerRadius="80%"`). Rows with a non-positive value
 * draw no slice but keep their legend color.
 *
 * Platform divergences: `className` becomes `style`; the tooltip opens by
 * tapping a slice or its legend entry (legend entries are accessible buttons
 * that read the value; on web a slice reacts to a DOM click, since
 * react-native-svg's `onPress` would hand responder handlers to the DOM); no
 * animation on mount.
 *
 * @example
 * <PieChart data={plans} index="plan" category="users" donut />
 */
export function PieChart({
  data,
  category,
  index,
  colors,
  height = 300,
  width,
  donut = false,
  showLegend = true,
  showTooltip = true,
  valueFormatter,
  loading = false,
  emptyState,
  style,
}: PieChartProps) {
  const palette = useChartColors(colors);
  const [selected, setSelected] = useState<number | null>(null);
  const format = valueFormatter ?? String;
  const values = data.map((row) => cellValue(row, category));
  const names = data.map((row) => String(row[index] ?? ''));
  const color = (row: number) => palette[row % palette.length];
  const toggle = (row: number) => setSelected((current) => (current === row ? null : row));
  const active = showTooltip && selected !== null && selected < data.length ? selected : null;
  const valueText = (row: number) => (values[row] === null ? '—' : format(values[row] as number));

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
          ? names.map((name, row) => ({
              key: `${name}-${row}`,
              label: `${name}: ${valueText(row)}`,
              color: color(row),
              onPress: showTooltip ? () => toggle(row) : undefined,
            }))
          : undefined
      }>
      {(resolved) => {
        const outer = (Math.min(resolved, height) / 2) * 0.8;
        const cx = resolved / 2;
        const cy = height / 2;
        const slices = pieSlices(values, cx, cy, outer, donut ? outer * 0.6 : 0);
        return (
          <>
            <Svg width={resolved} height={height} accessibilityRole="image" accessibilityLabel={names.map((name, row) => `${name}: ${valueText(row)}`).join(', ')}>
              <G>
                {slices.map((slice) => (
                  <Path
                    key={slice.index}
                    testID={`pie-slice-${slice.index}`}
                    d={slice.path}
                    fill={color(slice.index)}
                    fillOpacity={active === null || active === slice.index ? 1 : 0.5}
                    {...svgPressProps(showTooltip ? () => toggle(slice.index) : undefined)}
                  />
                ))}
              </G>
            </Svg>
            <ChartTooltip
              width={resolved}
              content={
                active === null
                  ? null
                  : { title: names[active], x: cx, rows: [{ key: category, label: category, color: color(active), value: valueText(active) }] }
              }
            />
          </>
        );
      }}
    </ChartFrame>
  );
}
