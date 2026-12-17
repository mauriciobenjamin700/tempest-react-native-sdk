import { boundingBox, expandBounds } from '../bounds';
import {
  fitLiveView,
  kmPerPixel,
  projectLive,
  tilesForView,
  type PlacedTile,
} from '../live-route-view';
import type { PixelPoint } from '../projection';
import { pickScaleKm } from '../scale';
import type { Coordinate, GeoMarker } from '../types';

/** Inputs of {@link buildTrajectoryModel}: the props that decide the drawing. */
export interface TrajectoryModelInput {
  points: readonly Coordinate[];
  current?: Coordinate | null;
  markers?: readonly GeoMarker[];
  width: number;
  height: number;
  padding: number;
  tileUrl?: string;
  tileMaxZoom: number;
  showScale: boolean;
}

/** A marker with its projected pixel position. */
export interface PlacedMarker {
  marker: GeoMarker;
  index: number;
  point: PixelPoint;
}

/** Everything the `TrajectoryMap` draws, already projected into pixels. */
export interface TrajectoryModel {
  /** SVG `points` attribute of the path (`"x,y x,y"`), empty without points. */
  polyline: string;
  start: PixelPoint | null;
  end: PixelPoint | null;
  current: PixelPoint | null;
  markers: PlacedMarker[];
  tiles: PlacedTile[];
  /** The scale bar, or `null` when hidden or the view has no scale. */
  scale: { km: number; pixels: number } | null;
}

/**
 * Project the trajectory, current position, markers and tiles into the
 * viewport, auto-fitting every coordinate with a 12% margin.
 *
 * Same framing as the web `TrajectoryMap` (it uses the same
 * `live-route-view` helpers), pulled out of the component so it is tested
 * without rendering. The scale bar is at most 120 px or 35% of the width.
 *
 * @param input - Coordinates, viewport size and layer options.
 * @returns The drawing model, or `null` when there is nothing to plot.
 */
export function buildTrajectoryModel(input: TrajectoryModelInput): TrajectoryModel | null {
  const { points, current, markers = [], width, height, padding } = input;
  const all: Coordinate[] = [...points, ...(current ? [current] : []), ...markers];
  const box = boundingBox(all);
  if (!box) return null;

  const viewport = { width, height };
  const view = fitLiveView(expandBounds(box, 0.12), viewport, padding);
  if (!view) return null;

  const pixels = points.map((p) => projectLive(view, viewport, p));
  const perPixel = kmPerPixel(view);
  return {
    polyline: pixels.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    start: pixels[0] ?? null,
    end: pixels.length > 0 ? pixels[pixels.length - 1] : null,
    current: current ? projectLive(view, viewport, current) : null,
    markers: markers.map((marker, index) => ({
      marker,
      index,
      point: projectLive(view, viewport, marker),
    })),
    tiles: input.tileUrl ? tilesForView(view, viewport, input.tileUrl, input.tileMaxZoom) : [],
    scale:
      input.showScale && perPixel > 0 ? pickScaleKm(perPixel, Math.min(120, width * 0.35)) : null,
  };
}
