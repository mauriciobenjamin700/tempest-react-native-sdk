import type { ReactNode } from 'react';
import { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { AppTheme } from '../../../styles/theme';

import { badgeHalfWidth, formatBadge, hasInnerMark, markerGeometry } from './symbols';
import type { LiveRouteMarkerKind } from './types';

/** Palette resolved from the active `AppTheme` for map glyphs. */
export type LiveRouteColors = {
  origin: string;
  stop: string;
  destination: string;
  visited: string;
  vehicle: string;
  stale: string;
  route: string;
  trail: string;
  surface: string;
  onSolid: string;
  badge: string;
  road: string;
  roadCasing: string;
  axis: string;
};

/** Resolve semantic colors for `LiveRouteMap` and `LiveRouteMapLegend`. */
export function resolveLiveRouteColors(theme: AppTheme): LiveRouteColors {
  return {
    origin: theme.colors.success,
    stop: theme.colors.accent,
    destination: theme.colors.danger,
    visited: theme.colors.textMuted,
    vehicle: theme.colors.accent,
    stale: theme.colors.textMuted,
    route: theme.colors.accent,
    trail: theme.colors.success,
    surface: theme.colors.surface,
    onSolid: theme.colors.accentText,
    badge: theme.colors.danger,
    road: theme.colors.border,
    roadCasing: theme.colors.surface,
    axis: theme.colors.textMuted,
  };
}

/** Props for {@link MarkerShape}. */
export type MarkerShapeProps = {
  kind: LiveRouteMarkerKind;
  color: string;
  surface: string;
  onSolid: string;
  emphasis?: boolean;
  glyphText?: string;
  icon?: ReactNode;
};

/** SVG shape for an origin, stop or destination marker centered at `(0, 0)`. */
export function MarkerShape({
  kind,
  color,
  surface,
  onSolid,
  emphasis = false,
  glyphText,
  icon,
}: MarkerShapeProps) {
  const inner = hasInnerMark(glyphText, icon);
  const { half, outer } = markerGeometry(kind, emphasis, inner);

  return (
    <G>
      {emphasis ? <Circle r={outer} fill={color} fillOpacity={0.22} /> : null}
      {kind === 'destination' ? (
        <Rect
          x={-half}
          y={-half}
          width={half * 2}
          height={half * 2}
          rx={3}
          fill={color}
          stroke={surface}
          strokeWidth={2}
        />
      ) : (
        <Circle r={half} fill={color} stroke={surface} strokeWidth={2} />
      )}
      {glyphText ? (
        <SvgText
          x={0}
          y={4}
          fontSize={glyphText.length > 1 ? 9 : 11}
          fontWeight="700"
          textAnchor="middle"
          fill={onSolid}>
          {glyphText}
        </SvgText>
      ) : icon ? (
        <G transform="translate(-8, -8)">{icon}</G>
      ) : null}
    </G>
  );
}

/** Props for {@link BadgeShape}. */
export type BadgeShapeProps = {
  count: number;
  fill: string;
  stroke: string;
  textColor: string;
  offsetX?: number;
  offsetY?: number;
};

/** Count pill badge rendered at the corner of a marker or standalone in legend. */
export function BadgeShape({
  count,
  fill,
  stroke,
  textColor,
  offsetX = 0,
  offsetY = 0,
}: BadgeShapeProps) {
  const text = formatBadge(count);
  const half = badgeHalfWidth(count);
  return (
    <G transform={`translate(${offsetX}, ${offsetY})`}>
      <Rect
        x={-half}
        y={-8}
        width={half * 2}
        height={16}
        rx={8}
        fill={fill}
        stroke={stroke}
        strokeWidth={1.5}
      />
      <SvgText x={0} y={3.5} fontSize={10} fontWeight="700" textAnchor="middle" fill={textColor}>
        {text}
      </SvgText>
    </G>
  );
}

/** Props for {@link VehicleShape}. */
export type VehicleShapeProps = {
  heading?: number | null;
  color: string;
  surface: string;
  stale?: boolean;
  unmatched?: boolean;
};

/** SVG glyph for the live vehicle (arrow when heading is known, dot otherwise). */
export function VehicleShape({
  heading,
  color,
  surface,
  stale = false,
  unmatched = false,
}: VehicleShapeProps) {
  const hasHeading = typeof heading === 'number' && Number.isFinite(heading);
  const rotation = hasHeading ? heading : 0;

  return (
    <G>
      {!stale ? (
        <Circle
          r={15}
          fill={color}
          fillOpacity={0.18}
          stroke={unmatched ? color : undefined}
          strokeWidth={unmatched ? 1.5 : 0}
          strokeDasharray={unmatched ? '3 3' : undefined}
        />
      ) : null}
      {hasHeading ? (
        <G transform={`rotate(${rotation})`}>
          <Path
            d="M0,-10 L8,8 L0,4 L-8,8 Z"
            fill={color}
            stroke={surface}
            strokeWidth={2}
          />
        </G>
      ) : (
        <Circle r={8} fill={color} stroke={surface} strokeWidth={2} />
      )}
    </G>
  );
}
