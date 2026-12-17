import { G, Line, Text as SvgText } from 'react-native-svg';

import type { ChartChrome } from '../palette';
import type { PlotBox } from '../geometry';

type AxesProps = {
  box: PlotBox;
  ticks: number[];
  y: (value: number) => number;
  centers: number[];
  labels: string[];
  tickLabel: (value: number) => string;
  showGrid: boolean;
  chrome: ChartChrome;
};

const FONT_SIZE = 11;
const CHAR_WIDTH = 7;

/**
 * Grid, value-axis ticks and category labels of a cartesian chart. Category
 * labels are thinned to every n-th one when they would overlap, the way
 * recharts' `interval="preserveEnd"` keeps a dense axis legible.
 */
export function CartesianAxes({ box, ticks, y, centers, labels, tickLabel, showGrid, chrome }: AxesProps) {
  const longest = labels.reduce((max, label) => Math.max(max, label.length), 1);
  const band = centers.length > 0 ? box.width / centers.length : box.width;
  const every = Math.max(1, Math.ceil((longest * CHAR_WIDTH + 8) / Math.max(1, band)));
  const baseline = box.top + box.height;

  return (
    <G>
      {ticks.map((tick) => (
        <G key={`tick-${tick}`}>
          {showGrid ? (
            <Line
              x1={box.left}
              x2={box.left + box.width}
              y1={y(tick)}
              y2={y(tick)}
              stroke={chrome.grid}
              strokeDasharray="3 3"
            />
          ) : null}
          <SvgText x={box.left - 6} y={y(tick) + 4} fontSize={FONT_SIZE} fill={chrome.axis} textAnchor="end">
            {tickLabel(tick)}
          </SvgText>
        </G>
      ))}
      <Line x1={box.left} x2={box.left} y1={box.top} y2={baseline} stroke={chrome.axis} />
      <Line x1={box.left} x2={box.left + box.width} y1={baseline} y2={baseline} stroke={chrome.axis} />
      {centers.map((x, index) =>
        index % every === 0 ? (
          <SvgText key={`label-${index}`} x={x} y={baseline + 16} fontSize={FONT_SIZE} fill={chrome.axis} textAnchor="middle">
            {labels[index]}
          </SvgText>
        ) : null
      )}
    </G>
  );
}
