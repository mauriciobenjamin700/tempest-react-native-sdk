import { useEffect, useMemo, useRef } from 'react';

import { bearingDeg } from '../distance';
import { type LiveMapView, type LiveMapViewport, projectLive } from '../live-route-view';
import {
  createRoadMatcher,
  type MatchedFix,
  matchToRoads,
  type RoadFix,
} from '../map-matching';
import type { RoadEdge, RoadGraph } from '../road-graph';
import type { Coordinate } from '../types';

/** Snapped vehicle placement returned by {@link createVehicleSnapper}. */
export interface VehicleOnRoad<E extends RoadEdge = RoadEdge> {
  /** Matched coordinate, or raw position when no road is within reach. */
  position: Coordinate;
  /** Compass heading along the matched edge; `null` when unmatched. */
  heading: number | null;
  /** Full match record, or `null` when off every road. */
  match: MatchedFix<E> | null;
}

function edgeHeading<E extends RoadEdge>(roads: RoadGraph<E>, match: MatchedFix<E>): number {
  const a = roads.nodes[match.edge.from];
  const b = roads.nodes[match.edge.to];
  return match.reversed ? bearingDeg(b, a) : bearingDeg(a, b);
}

/** Match an entire trail to a road graph and return drawable polylines. */
export function snapTrail<E extends RoadEdge>(
  trail: readonly RoadFix[],
  roads: RoadGraph<E>,
): Coordinate[][] {
  const result = matchToRoads(trail, roads);
  const lines: Coordinate[][] = [];
  for (const route of result.routes) {
    let first: Coordinate | null = null;
    let last: Coordinate | null = null;
    for (let i = route.firstFix; i <= route.lastFix; i += 1) {
      const point = result.matches[i]?.point;
      if (point === undefined) continue;
      first ??= point;
      last = point;
    }
    if (first === null || last === null || (first === last && route.edges.length === 1)) {
      continue;
    }
    const line: Coordinate[] = [first];
    for (let k = 0; k < route.edges.length - 1; k += 1) {
      const step = route.edges[k];
      line.push(roads.nodes[step.reversed ? step.edge.from : step.edge.to]);
    }
    line.push(last);
    lines.push(line);
  }
  return lines;
}

/** Create a live vehicle snapper backed by `createRoadMatcher`. */
export function createVehicleSnapper<E extends RoadEdge>(
  roads: RoadGraph<E>,
): (position: RoadFix) => VehicleOnRoad<E> {
  const matcher = createRoadMatcher(roads);
  return (position) => {
    const { current } = matcher.push(position);
    return current
      ? { position: current.point, heading: edgeHeading(roads, current), match: current }
      : { position, heading: null, match: null };
  };
}

/** Result of {@link useRoadSnap}. */
export interface RoadSnap<E extends RoadEdge = RoadEdge> {
  /** Snapped vehicle placement when `roads` and `position` are set. */
  vehicle: VehicleOnRoad<E> | null;
  /** Matched trail polylines when `roads` and `trail` are set. */
  trail: Coordinate[][] | null;
}

/**
 * Snap the vehicle position and traveled trail to a road graph when `roads` is
 * provided. Invokes `onMatch` whenever a new matched vehicle result is produced.
 */
export function useRoadSnap<E extends RoadEdge>(
  roads: RoadGraph<E> | undefined,
  position: RoadFix | undefined,
  trail: readonly RoadFix[] | undefined,
  onMatch: ((match: MatchedFix<E> | null) => void) | undefined,
): RoadSnap<E> {
  const snapVehicle = useMemo(() => (roads ? createVehicleSnapper(roads) : null), [roads]);
  const latitude = position?.latitude;
  const longitude = position?.longitude;
  const timestamp = position?.timestamp;

  const vehicle = useMemo<VehicleOnRoad<E> | null>(() => {
    if (!snapVehicle || latitude === undefined || longitude === undefined) return null;
    return snapVehicle(
      timestamp === undefined ? { latitude, longitude } : { latitude, longitude, timestamp },
    );
  }, [snapVehicle, latitude, longitude, timestamp]);

  const snappedTrail = useMemo(
    () => (roads && trail && trail.length > 0 ? snapTrail(trail, roads) : null),
    [roads, trail],
  );

  const onMatchRef = useRef(onMatch);
  useEffect(() => {
    onMatchRef.current = onMatch;
  });
  useEffect(() => {
    if (vehicle) onMatchRef.current?.(vehicle.match);
  }, [vehicle]);

  return { vehicle, trail: snappedTrail };
}

const ROAD_CULL_MARGIN_PX = 16;

/** Serialize visible edges of a road graph into a single SVG path string. */
export function roadsPath(
  roads: RoadGraph<RoadEdge>,
  view: LiveMapView,
  viewport: LiveMapViewport,
): string {
  const points = roads.nodes.map((node) => projectLive(view, viewport, node));
  const min = -ROAD_CULL_MARGIN_PX;
  const maxX = viewport.width + ROAD_CULL_MARGIN_PX;
  const maxY = viewport.height + ROAD_CULL_MARGIN_PX;
  let d = '';
  for (const edge of roads.edges) {
    const a = points[edge.from];
    const b = points[edge.to];
    if (
      (a.x < min && b.x < min) ||
      (a.x > maxX && b.x > maxX) ||
      (a.y < min && b.y < min) ||
      (a.y > maxY && b.y > maxY)
    ) {
      continue;
    }
    d += `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }
  return d;
}

/** Serialize multiple coordinate polylines into a single SVG path string. */
export function linesPath(
  lines: readonly (readonly Coordinate[])[],
  view: LiveMapView,
  viewport: LiveMapViewport,
): string {
  let d = '';
  for (const line of lines) {
    if (line.length < 2) continue;
    line.forEach((coord, idx) => {
      const p = projectLive(view, viewport, coord);
      d += `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    });
  }
  return d;
}

/** Serialize a single polyline for an SVG `points` attribute. */
export function toPolylinePoints(
  coords: readonly Coordinate[] | undefined,
  view: LiveMapView,
  viewport: LiveMapViewport,
): string {
  if (!coords || coords.length < 2) return '';
  return coords
    .map((coord) => {
      const p = projectLive(view, viewport, coord);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');
}
