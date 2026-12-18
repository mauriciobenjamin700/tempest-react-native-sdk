import { Circle, G, Image, Line, Polyline, Text as SvgText } from 'react-native-svg';

import type { AppTheme } from '../../../styles/theme';

import { formatScale } from '../scale';
import type { TrajectoryModel } from './geometry';

/** Props of {@link TrajectoryLayers}. */
export interface TrajectoryLayersProps {
  model: TrajectoryModel;
  theme: AppTheme;
  width: number;
  height: number;
  padding: number;
  showGrid: boolean;
  hasTiles: boolean;
  hasCurrent: boolean;
  strokeColor?: string;
}

const GRID_FRACTIONS = [0.25, 0.5, 0.75] as const;

/**
 * The SVG content of `TrajectoryMap`: tiles, grid, path, start/end/current
 * dots, markers and the scale bar, in that paint order — the same layers and
 * token colors as the web map's CSS module.
 *
 * The web pulse around the current position is a CSS keyframe; here it is the
 * same halo, static, so the map never re-renders on a timer. The scale label's
 * surface-colored halo is a second text drawn underneath, because
 * react-native-svg has no `paint-order`.
 *
 * @param props - Drawing model, theme and layer switches.
 * @returns The SVG children.
 */
export function TrajectoryLayers({
  model,
  theme,
  width,
  height,
  padding,
  showGrid,
  hasTiles,
  hasCurrent,
  strokeColor,
}: TrajectoryLayersProps) {
  const { colors } = theme;
  const dot = { stroke: colors.surface, strokeWidth: 2 };
  const label = {
    x: (model.scale?.pixels ?? 0) / 2,
    y: -8,
    textAnchor: 'middle' as const,
    fontSize: theme.typography.caption.fontSize,
  };
  return (
    <>
      {model.tiles.map((tile) => (
        <Image
          key={`${tile.url}@${tile.x.toFixed(0)}`}
          href={tile.url}
          x={tile.x}
          y={tile.y}
          width={tile.size + 0.5}
          height={tile.size + 0.5}
          preserveAspectRatio="none"
        />
      ))}
      {showGrid && !hasTiles ? (
        <G stroke={colors.border} strokeWidth={1} strokeDasharray="3 5" opacity={0.5}>
          {GRID_FRACTIONS.map((f) => (
            <Line key={`h${f}`} x1={0} y1={height * f} x2={width} y2={height * f} />
          ))}
          {GRID_FRACTIONS.map((f) => (
            <Line key={`v${f}`} x1={width * f} y1={0} x2={width * f} y2={height} />
          ))}
        </G>
      ) : null}
      {model.polyline ? (
        <Polyline
          testID="trajectory-path"
          points={model.polyline}
          fill="none"
          stroke={strokeColor ?? colors.primary}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
      {model.start ? (
        <Circle cx={model.start.x} cy={model.start.y} r={5} fill={colors.successSolid} {...dot} />
      ) : null}
      {model.end && !hasCurrent ? (
        <Circle cx={model.end.x} cy={model.end.y} r={5} fill={colors.primary} {...dot} />
      ) : null}
      {model.current ? (
        <G testID="trajectory-current">
          <Circle cx={model.current.x} cy={model.current.y} r={10} fill={colors.primary} opacity={0.25} />
          <Circle cx={model.current.x} cy={model.current.y} r={5} fill={colors.primary} {...dot} />
        </G>
      ) : null}
      {model.markers.map(({ marker, index, point }) => (
        <Circle
          key={marker.id ?? index}
          cx={point.x}
          cy={point.y}
          r={marker.radius ?? 6}
          fill={marker.color ?? colors.primary}
          {...dot}
        />
      ))}
      {model.scale ? (
        <G testID="trajectory-scale" transform={`translate(${padding}, ${height - padding})`}>
          <G stroke={colors.text} strokeWidth={2}>
            <Line x1={0} y1={0} x2={model.scale.pixels} y2={0} />
            <Line x1={0} y1={-4} x2={0} y2={4} />
            <Line x1={model.scale.pixels} y1={-4} x2={model.scale.pixels} y2={4} />
          </G>
          <SvgText {...label} fill={colors.surface} stroke={colors.surface} strokeWidth={3}>
            {formatScale(model.scale.km)}
          </SvgText>
          <SvgText {...label} fill={colors.text}>
            {formatScale(model.scale.km)}
          </SvgText>
        </G>
      ) : null}
    </>
  );
}
