import Svg, { Circle, G, Line, Polygon, Text as SvgText } from 'react-native-svg';

import { svgPressProps } from '../../ui/internal/svgProps';
import type { ChartChrome } from '../palette';
import {
  formatPoints,
  polarPoint,
  radarAxisAngle,
  radarGridRings,
  radarPolygonPoints,
} from '../radarGeometry';

const GRID_LEVELS = 4;
const LABEL_OFFSET = 16;

type RadarPlotProps = {
  width: number;
  height: number;
  names: string[];
  categories: string[];
  seriesValues: (number | null)[][];
  maxValue: number;
  palette: string[];
  chrome: ChartChrome;
  labels?: Record<string, string>;
  showGrid: boolean;
  showTooltip: boolean;
  active: number | null;
  onSelect: (index: number) => void;
};

/**
 * SVG plot layer of `RadarChart`: concentric polygon grid rings, radial axes,
 * labels, translucent series polygons and tappable vertices.
 */
export function RadarPlot({
  width,
  height,
  names,
  categories,
  seriesValues,
  maxValue,
  palette,
  chrome,
  labels,
  showGrid,
  showTooltip,
  active,
  onSelect,
}: RadarPlotProps) {
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.max(12, Math.min(width, height) / 2 - 36);
  const rings = showGrid ? radarGridRings(names.length, GRID_LEVELS, cx, cy, radius) : [];

  return (
    <Svg
      width={width}
      height={height}
      accessibilityRole="image"
      accessibilityLabel={`Radar chart: ${categories.map((c) => labels?.[c] ?? c).join(', ')}`}>
      <G>
        {rings.map((ring, level) => (
          <Polygon
            key={`ring-${level}`}
            testID={`radar-grid-${level}`}
            points={formatPoints(ring)}
            fill="none"
            stroke={chrome.grid}
            strokeWidth={1}
          />
        ))}
        {names.map((name, rowIndex) => {
          const angle = radarAxisAngle(rowIndex, names.length);
          const end = polarPoint(cx, cy, radius, angle);
          const labelPoint = polarPoint(cx, cy, radius + LABEL_OFFSET, angle);
          return (
            <G key={`axis-${rowIndex}`}>
              {showGrid ? (
                <Line x1={cx} y1={cy} x2={end.x} y2={end.y} stroke={chrome.grid} strokeWidth={1} />
              ) : null}
              <SvgText
                x={labelPoint.x}
                y={labelPoint.y}
                fill={chrome.axis}
                fontSize={11}
                textAnchor="middle"
                alignmentBaseline="middle">
                {name}
              </SvgText>
            </G>
          );
        })}
        {categories.map((category, seriesIndex) => {
          const color = palette[seriesIndex % palette.length];
          const points = radarPolygonPoints(seriesValues[seriesIndex] ?? [], maxValue, cx, cy, radius);
          return (
            <G key={category}>
              <Polygon
                testID={`radar-series-${category}`}
                points={formatPoints(points)}
                fill={color}
                fillOpacity={0.3}
                stroke={color}
                strokeWidth={2}
              />
              {points.map((pt, rowIndex) => (
                <Circle
                  key={`${category}-${rowIndex}`}
                  testID={`radar-point-${category}-${rowIndex}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={active === rowIndex ? 5 : 3.5}
                  fill={color}
                  {...svgPressProps(showTooltip ? () => onSelect(rowIndex) : undefined)}
                />
              ))}
            </G>
          );
        })}
      </G>
    </Svg>
  );
}
