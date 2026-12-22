import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';

import { boundingBox, expandBounds } from '../bounds';
import {
  detachLiveView,
  fitLiveView,
  INITIAL_LIVE_VIEW_STATE,
  type LiveMapView,
  type LiveMapViewport,
  type LiveViewState,
  panLiveView,
  resolveLiveView,
  tilesForView,
} from '../live-route-view';
import type { MatchedFix, RoadFix } from '../map-matching';
import type { RoadEdge, RoadGraph } from '../road-graph';
import type { Coordinate } from '../types';
import { linesPath, roadsPath, toPolylinePoints, useRoadSnap } from './snap';
import type { LiveRouteMarker, LiveVehicle } from './types';

type ControllerInput<E extends RoadEdge> = {
  route?: readonly Coordinate[];
  trail?: readonly RoadFix[];
  vehicle?: LiveVehicle | null;
  markers: readonly LiveRouteMarker[];
  follow: boolean;
  panEnabled: boolean;
  viewport: LiveMapViewport;
  padding: number;
  tileUrl?: string;
  tileMaxZoom: number;
  roads?: RoadGraph<E>;
  onMatch?: (match: MatchedFix<E> | null) => void;
};

/** View framing, road snapping, pan gesture and SVG path memoization for `LiveRouteMap`. */
export function useLiveRouteController<E extends RoadEdge>({
  route,
  trail,
  vehicle,
  markers,
  follow,
  panEnabled,
  viewport,
  padding,
  tileUrl,
  tileMaxZoom,
  roads,
  onMatch,
}: ControllerInput<E>) {
  const [viewState, setViewState] = useState<LiveViewState>(INITIAL_LIVE_VIEW_STATE);
  const dragOrigin = useRef<LiveMapView | null>(null);

  const snap = useRoadSnap(roads, vehicle?.position, trail, onMatch);
  const shownVehicle: LiveVehicle | null =
    vehicle && snap.vehicle
      ? {
          ...vehicle,
          position: snap.vehicle.position,
          heading: vehicle.heading ?? snap.vehicle.heading,
        }
      : (vehicle ?? null);

  const planned: Coordinate[] = [...(route ?? []), ...markers];
  const anchor = shownVehicle?.position ?? trail?.[0] ?? null;
  const frame = planned.length > 0 ? planned : anchor ? [anchor] : [];
  const box = boundingBox(frame);
  const fitted = fitLiveView(box ? expandBounds(box, 0.06) : null, viewport, padding);
  const target = follow && shownVehicle ? shownVehicle.position : null;
  const resolved = resolveLiveView(viewState, { fitted, target, viewport });
  const view = resolved.view;
  const viewRef = useRef<LiveMapView | null>(view);
  useEffect(() => {
    viewRef.current = view;
  });

  const pan = usePanGesture({
    runOnJS: true,
    enabled: Boolean(view) && panEnabled,
    minDistance: 8,
    shouldCancelWhenOutside: false,
    testID: 'live-route-pan',
    onBegin: useCallback(() => {
      dragOrigin.current = viewRef.current;
    }, []),
    onUpdate: useCallback((event: { translationX: number; translationY: number }) => {
      if (!dragOrigin.current) return;
      const from = dragOrigin.current;
      setViewState((prev) => detachLiveView(prev, panLiveView(from, event.translationX, event.translationY)));
    }, []),
    onFinalize: useCallback(() => {
      dragOrigin.current = null;
    }, []),
  });

  const routePoints = useMemo(() => (view ? toPolylinePoints(route, view, viewport) : ''), [route, view, viewport]);
  const trailPoints = useMemo(() => (view && !snap.trail ? toPolylinePoints(trail, view, viewport) : ''), [trail, snap.trail, view, viewport]);
  const snappedTrailPath = useMemo(() => (view && snap.trail ? linesPath(snap.trail, view, viewport) : ''), [snap.trail, view, viewport]);
  const roadPath = useMemo(() => (view && roads ? roadsPath(roads, view, viewport) : ''), [roads, view, viewport]);
  const tiles = useMemo(() => (view && tileUrl ? tilesForView(view, viewport, tileUrl, tileMaxZoom) : []), [view, viewport, tileUrl, tileMaxZoom]);

  return {
    view,
    target,
    detached: resolved.detached,
    setViewState,
    pan,
    shownVehicle,
    vehicleRoadMatch: snap.vehicle ? (snap.vehicle.match ? ('snapped' as const) : ('raw' as const)) : undefined,
    routePoints,
    trailPoints,
    snappedTrailPath,
    roadPath,
    tiles,
  };
}
