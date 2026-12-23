import type { ReactNode } from 'react';
import { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { AppTheme } from '../../../styles/theme';

import { badgeHalfWidth, formatBadge, hasInnerMark, markerGeometry } from './symbols';
import type { LiveRouteMarkerKind } from './types';

/** Marker fills that can carry a glyph (`glyphText` or `icon`). */
export type LiveRouteInkFill = 'origin' | 'stop' | 'destination' | 'visited';

/**
 * Palette resolved from the active `AppTheme` for map glyphs. `ink` holds
 * the glyph color for each marker fill and `badgeInk` the count over
 * `badge`, so every fill carries its own measured pair instead of one shared
 * light ink.
 */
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
  ink: Record<LiveRouteInkFill, string>;
  badge: string;
  badgeInk: string;
  road: string;
  roadCasing: string;
  axis: string;
};

/**
 * Resolve semantic colors for `LiveRouteMap` and `LiveRouteMapLegend`.
 *
 * Fill and glyph ink follow the web SDK pairs: `origin` is `successFg` with
 * `surface` ink, `stop` `infoSolid` / `infoOnSolid`, `destination`
 * `dangerSolid` / `dangerOnSolid`, `visited` and the stale vehicle
 * `textSecondary` (the web `--tempest-text-muted` role) with `surface` ink,
 * and the count badge `neutralSolid` / `neutralOnSolid`. One white ink for
 * every fill measured 1.74:1 on the dark `success` fill.
 *
 * @param theme Active app theme.
 * @returns The map palette.
 */
export function resolveLiveRouteColors(theme: AppTheme): LiveRouteColors {
  const c = theme.colors;
  return {
    origin: c.successFg,
    stop: c.infoSolid,
    destination: c.dangerSolid,
    visited: c.textSecondary,
    vehicle: c.accent,
    stale: c.textSecondary,
    route: c.accent,
    trail: c.success,
    surface: c.surface,
    ink: {
      origin: c.surface,
      stop: c.infoOnSolid,
      destination: c.dangerOnSolid,
      visited: c.surface,
    },
    badge: c.neutralSolid,
    badgeInk: c.neutralOnSolid,
    road: c.border,
    roadCasing: c.surface,
    axis: c.textMuted,
  };
}

/** Props for {@link MarkerShape}. */
export type MarkerShapeProps = {
  kind: LiveRouteMarkerKind;
  color: string;
  surface: string;
  /** Color of `glyphText` over `color`. */
  ink: string;
  emphasis?: boolean;
  glyphText?: string;
  icon?: ReactNode;
};

/** SVG shape for an origin, stop or destination marker centered at `(0, 0)`. */
export function MarkerShape({
  kind,
  color,
  surface,
  ink,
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
          fill={ink}>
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
