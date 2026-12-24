import type { ReactNode } from 'react';

import type { LiveRouteMarkerKind } from './types';

const MARKER_HALF_SIZE: Record<LiveRouteMarkerKind, number> = {
  origin: 10,
  stop: 8,
  destination: 9,
};

const CONTENT_HALF_SIZE = 10;

/** Multiplier applied to emphasized markers before the halo is drawn. */
export const EMPHASIS_FACTOR = 1.4;

const EMPHASIS_HALO = 6;

/** Minimum pointer hit radius (44 px diameter) regardless of `markerScale`. */
export const MARKER_HIT_RADIUS = 22;

/** Geometry of one marker glyph at scale 1. */
export interface MarkerGeometry {
  /** Half size of the shape (circle radius or half square side). */
  half: number;
  /** Outer radius including emphasis halo when active. */
  outer: number;
  /** Focus / clearance radius. */
  focus: number;
}

/**
 * Compute marker glyph radii for a given kind, emphasis flag and inner mark.
 */
export function markerGeometry(
  kind: LiveRouteMarkerKind,
  emphasis: boolean,
  hasContent: boolean,
): MarkerGeometry {
  const base = hasContent
    ? Math.max(MARKER_HALF_SIZE[kind], CONTENT_HALF_SIZE)
    : MARKER_HALF_SIZE[kind];
  const half = emphasis ? base * EMPHASIS_FACTOR : base;
  const outer = emphasis ? half + EMPHASIS_HALO : half;
  return { half, outer, focus: Math.max(16, outer + 4) };
}

/** Normalize `markerScale`: non-finite or non-positive values fall back to `1`. */
export function resolveMarkerScale(scale: number | undefined): number {
  return scale !== undefined && Number.isFinite(scale) && scale > 0 ? scale : 1;
}

/** Whether a marker renders text or an icon inside its shape. */
export function hasInnerMark(glyphText: string | undefined, icon: ReactNode): boolean {
  return (
    (glyphText !== undefined && glyphText !== '') ||
    (icon !== undefined && icon !== null && icon !== false)
  );
}

/** Format a count badge (`"99+"` past 99). */
export function formatBadge(count: number): string {
  return count > 99 ? '99+' : String(count);
}

/** Half width of the count badge pill at scale 1. */
export function badgeHalfWidth(count: number): number {
  const length = formatBadge(count).length;
  return length > 1 ? 4 + length * 3.5 : 9;
}
