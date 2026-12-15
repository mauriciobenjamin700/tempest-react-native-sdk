/**
 * Geo module: coordinates, distance, bounds, projection, travel estimate,
 * OSRM routing, road matching and the expo-location position tracker.
 *
 * Not ported yet from the web SDK's `geo` module: the `TrajectoryMap`,
 * `LiveRouteMap` and `LiveRouteMapLegend` components and their internal
 * helpers (map scale, live-route snapping, glyphs). They are SVG/CSS map views
 * and need a react-native-svg rewrite of their own.
 *
 * @packageDocumentation
 */
export type {
  Coordinate,
  GeoBounds,
  GeoMarker,
  TrackPoint,
  TravelEstimate,
  TravelMode,
} from './types';
export {
  clampLatitude,
  isCoordinate,
  isValidLatitude,
  isValidLongitude,
  normalizeLongitude,
} from './types';
export { bearingDeg, EARTH_RADIUS_KM, haversineKm, pathLengthKm, toRadians } from './distance';
export {
  DEFAULT_CAR_SPEED_KMH,
  DEFAULT_CIRCUITY_FACTOR,
  DEFAULT_MODE_DURATION_FACTORS,
  estimateTravel,
  type EstimateTravelOptions,
} from './estimate';
export { boundingBox, boundsCenter, expandBounds } from './bounds';
export {
  fitProjection,
  projectMercator,
  unprojectMercator,
  type FitProjectionOptions,
  type FittedProjection,
  type MercatorPoint,
  type PixelPoint,
} from './projection';
export { createOSRMBackend, type OSRMBackendOptions, type RoutingBackend } from './routing';
export {
  createPositionTracker,
  POSITION_PERMISSION_DENIED,
  POSITION_UNAVAILABLE,
  type CreatePositionTrackerOptions,
  type PositionTracker,
  type PositionTrackerError,
  type TrackerStatus,
} from './create-position-tracker';
export { createRoadGraph, type CreateRoadGraphInput, type RoadEdge, type RoadGraph } from './road-graph';
export {
  createRoadMatcher,
  matchToRoads,
  ROAD_MATCH_DEFAULTS,
  ROAD_MATCHER_DEFAULT_LAG,
  type CommittedMatch,
  type CreateRoadMatcherOptions,
  type MatchedFix,
  type MatchedRoute,
  type MatchToRoadsOptions,
  type RoadFix,
  type RoadMatcher,
  type RoadMatcherUpdate,
  type RoadMatchResult,
  type RoadTraversal,
} from './map-matching';
