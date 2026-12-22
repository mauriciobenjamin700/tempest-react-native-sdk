import { useState } from 'react';

import { ChartFrame } from '../ChartFrame';
import { ChartTooltip } from '../ChartFrame/tooltip';
import { cellValue } from '../geometry';
import { useChartChrome, useChartColors } from '../palette';
import { radarMaxValue } from '../radarGeometry';
import { type CartesianChartProps, seriesName } from '../types';

import { RadarPlot } from './RadarPlot';

/**
 * RadarChart drawn with `react-native-svg`, mirroring the web SDK's recharts
 * wrapper (`data`, `index`, `categories`, `colors`, `height`, `width`,
 * `showLegend`, `showTooltip`, `showGrid`, `valueFormatter`, `labels`).
 *
 * Plots one translucent polygon per entry in `categories` over polygonal grid
 * rings and radial axes. `index` drives the angular axis labels.
 *
 * Platform divergences: `className` becomes `style`; tooltips open by tapping
 * a vertex and close by tapping it again.
 *
 * @example
 * <RadarChart data={skills} index="axis" categories={['alice', 'bob']} />
 */
export function RadarChart({
  data,
  index,
  categories,
  colors,
  height = 300,
  width,
  showLegend = true,
  showGrid = true,
  showTooltip = true,
  valueFormatter,
  labels,
  loading = false,
  emptyState,
  style,
}: CartesianChartProps) {
  const palette = useChartColors(colors);
  const chrome = useChartChrome();
  const [selected, setSelected] = useState<number | null>(null);
  const format = valueFormatter ?? String;
  const names = data.map((row) => String(row[index] ?? ''));
  const seriesValues = categories.map((category) => data.map((row) => cellValue(row, category)));
  const maxValue = radarMaxValue(seriesValues.flat());
  const toggle = (rowIndex: number) =>
    setSelected((current) => (current === rowIndex ? null : rowIndex));
  const active = showTooltip && selected !== null && selected < data.length ? selected : null;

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
          ? categories.map((category, i) => ({
              key: category,
              label: seriesName(labels, category),
              color: palette[i % palette.length],
            }))
          : undefined
      }>
      {(resolved) => (
        <>
          <RadarPlot
            width={resolved}
            height={height}
            names={names}
            categories={categories}
            seriesValues={seriesValues}
            maxValue={maxValue}
            palette={palette}
            chrome={chrome}
            labels={labels}
            showGrid={showGrid}
            showTooltip={showTooltip}
            active={active}
            onSelect={toggle}
          />
          <ChartTooltip
            width={resolved}
            content={
              active === null
                ? null
                : {
                    title: names[active],
                    x: resolved / 2,
                    rows: categories.map((category, i) => {
                      const raw = cellValue(data[active], category);
                      return {
                        key: category,
                        label: seriesName(labels, category),
                        color: palette[i % palette.length],
                        value: raw === null ? '—' : format(raw),
                      };
                    }),
                  }
            }
          />
        </>
      )}
    </ChartFrame>
  );
}
