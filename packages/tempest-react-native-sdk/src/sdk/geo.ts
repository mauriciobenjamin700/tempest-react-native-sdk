/**
 * `tempest-react-native-sdk/geo` entry.
 */
export {
  bearingDeg,
  EARTH_RADIUS_KM,
  haversineKm,
  pathLengthKm,
  toRadians,
} from '../services/geo/distance';
export { boundingBox, boundsCenter, expandBounds } from '../services/geo/bounds';
export {
  clampLatitude,
  isCoordinate,
  isValidLatitude,
  isValidLongitude,
  normalizeLongitude,
  type Coordinate,
  type GeoBounds,
  type GeoMarker,
  type TrackPoint,
  type TravelEstimate,
  type TravelMode,
} from '../services/geo/types';
export {
  createOSRMBackend,
  RoutingError,
  type OSRMBackendOptions,
  type RoutingBackend,
} from '../services/geo/routing';
export {
  POSITION_PERMISSION_DENIED,
  POSITION_TIMEOUT,
  POSITION_UNAVAILABLE,
  type GeolocationErrorCode,
} from '../services/geo/position-error';
export {
  createPositionTracker,
  type CreatePositionTrackerOptions,
  type PositionTracker,
  type PositionTrackerError,
  type TrackerStatus,
} from '../services/geo/create-position-tracker';
export {
  createRoadGraph,
  type CreateRoadGraphInput,
  type RoadEdge,
  type RoadGraph,
} from '../services/geo/road-graph';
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
} from '../services/geo/map-matching';
export {
  DEFAULT_CAR_SPEED_KMH,
  DEFAULT_CIRCUITY_FACTOR,
  DEFAULT_MODE_DURATION_FACTORS,
  estimateTravel,
  type EstimateTravelOptions,
} from '../services/geo/estimate';
export {
  fitProjection,
  projectMercator,
  unprojectMercator,
  type FitProjectionOptions,
  type FittedProjection,
  type MercatorPoint,
  type PixelPoint,
} from '../services/geo/projection';
export { TrajectoryMap, type TrajectoryMapProps } from '../services/geo/TrajectoryMap';
export {
  LiveRouteMap,
  LiveRouteMapLegend,
  type LiveRouteLegendItem,
  type LiveRouteLegendSymbol,
  type LiveRouteMapLegendProps,
  type LiveRouteMapProps,
  type LiveRouteMarker,
  type LiveRouteMarkerKind,
  type LiveVehicle,
} from '../services/geo/LiveRouteMap';

export {
  usePositionTracker,
  type UsePositionTrackerOptions,
  type UsePositionTrackerResult,
} from '../shared/hooks/usePositionTracker';

export {
  useGeolocation,
  type GeolocationCoords,
  type GeolocationError,
  type GeolocationState,
  type UseGeolocationOptions,
} from '../shared/hooks/useGeolocation';
