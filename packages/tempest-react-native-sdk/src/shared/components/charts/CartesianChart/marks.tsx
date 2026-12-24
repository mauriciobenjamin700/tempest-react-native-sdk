import { G, Path, Rect } from 'react-native-svg';

import { areaPath, cellValue, type ChartPoint, monotonePath } from '../geometry';
import type { ChartData, ChartSeriesStyle } from '../types';

/** Everything a mark renderer needs to place its shapes. */
export type MarkContext = {
  data: ChartData;
  categories: string[];
  palette: string[];
  centers: number[];
  band: number;
  y: (value: number) => number;
  stack: boolean;
  seriesStyle?: Record<string, ChartSeriesStyle>;
};

/**
 * Stacked bounds of every series per row: `[low, high]` in value space.
 * Positive values stack upwards from zero and negative ones downwards, as
 * recharts does; a missing cell occupies no height.
 */
function stackBounds(ctx: MarkContext): ([number, number] | null)[][] {
  const positive = ctx.data.map(() => 0);
  const negative = ctx.data.map(() => 0);
  return ctx.categories.map((category) =>
    ctx.data.map((row, index): [number, number] | null => {
      const value = cellValue(row, category);
      if (value === null) return null;
      if (!ctx.stack) return [0, value];
      const from = value >= 0 ? positive[index] : negative[index];
      const to = from + value;
      if (value >= 0) positive[index] = to;
      else negative[index] = to;
      return [from, to];
    })
  );
}

/** Grouped or stacked bars, 80% of each band, as recharts' default category gap. */
export function Bars(ctx: MarkContext) {
  const bounds = stackBounds(ctx);
  const inner = ctx.band * 0.8;
  const width = ctx.stack ? inner : inner / Math.max(1, ctx.categories.length);
  return (
    <G>
      {bounds.map((series, s) =>
        series.map((bound, index) => {
          if (!bound) return null;
          const top = ctx.y(Math.max(bound[0], bound[1]));
          const bottom = ctx.y(Math.min(bound[0], bound[1]));
          const x = ctx.centers[index] - inner / 2 + (ctx.stack ? 0 : s * width);
          return (
            <Rect
              key={`${s}-${index}`}
              x={x}
              y={top}
              width={Math.max(1, width - (ctx.stack ? 0 : 1))}
              height={Math.max(0, bottom - top)}
              fill={ctx.palette[s % ctx.palette.length]}
            />
          );
        })
      )}
    </G>
  );
}

/** Splits a series into runs of consecutive present values; a gap breaks the line. */
function runs(bounds: ([number, number] | null)[], ctx: MarkContext): { top: ChartPoint[]; bottom: ChartPoint[] }[] {
  const out: { top: ChartPoint[]; bottom: ChartPoint[] }[] = [];
  let current: { top: ChartPoint[]; bottom: ChartPoint[] } | null = null;
  bounds.forEach((bound, index) => {
    if (!bound) {
      current = null;
      return;
    }
    if (!current) {
      current = { top: [], bottom: [] };
      out.push(current);
    }
    current.top.push({ x: ctx.centers[index], y: ctx.y(bound[1]) });
    current.bottom.push({ x: ctx.centers[index], y: ctx.y(bound[0]) });
  });
  return out;
}

/** Monotone lines, one per series; with `filled`, the area below (or between stacked series) at 30% opacity. */
export function Lines({ filled, ...ctx }: MarkContext & { filled: boolean }) {
  const bounds = stackBounds(ctx);
  return (
    <G>
      {bounds.map((series, s) => {
        const category = ctx.categories[s];
        const style = ctx.seriesStyle?.[category];
        const color = ctx.palette[s % ctx.palette.length];
        const strokeWidth = style?.strokeWidth ?? 2;
        const dashArray = style?.dashed ? '4 4' : undefined;
        return runs(series, ctx).map((run, r) => (
          <G key={`${s}-${r}`}>
            {filled ? <Path d={areaPath(run.top, run.bottom)} fill={color} fillOpacity={0.3} /> : null}
            <Path
              d={monotonePath(run.top)}
              stroke={color}
              strokeWidth={strokeWidth}
              strokeDasharray={dashArray}
              fill="none"
            />
          </G>
        ));
      })}
    </G>
  );
}
