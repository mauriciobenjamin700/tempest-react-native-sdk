# Geolocation (`/geo`)

The `tempest-react-native-sdk/geo` subpath gathers everything about latitude and
longitude: reading the device position, recording a trajectory, computing distances,
estimating travel time, snapping a GPS trace to the streets (*map-matching*) and drawing
maps — **with no paid API and no external server**. Maps are SVG drawn with
`react-native-svg`, with no map library; tiles only show up if you point at a server
**you** host.

Types and math mirror the `geo` module of `tempest-fastapi-sdk`, so a distance or
estimate computed in the app matches the backend's.

```tsx
import { haversineKm, LiveRouteMap, usePositionTracker } from 'tempest-react-native-sdk/geo';
```

The [platform APIs tutorial](../tutorial/platform-apis.md) shows `LiveRouteMap` in a
short example. This page is the full reference of the subpath.

## Installation

```bash
npx expo install expo-location
```

| Dependency | What for | Optional? |
| --- | --- | --- |
| `expo-location` | `useGeolocation`, `usePositionTracker`, `createPositionTracker` | Yes: only those three use it, and it is loaded on first use |
| `react-native-svg` | `TrajectoryMap`, `LiveRouteMap`, `LiveRouteMapLegend` | No: required SDK peer |
| `react-native-gesture-handler` | dragging `LiveRouteMap` | No: required SDK peer |

!!! info "`expo-location` is only loaded when you read the position"
    `/geo` does not import `expo-location` at module top level: an app that only uses
    `haversineKm`, `estimateTravel` or road matching bundles and runs without it. Without the
    peer, `useGeolocation` and the tracker report `POSITION_UNAVAILABLE` with a message that
    names `npx expo install expo-location`.

Permission messages live in the `expo-location` config plugin in `app.json`:

```json
{
  "expo": {
    "plugins": [
      [
        "expo-location",
        {
          "locationWhenInUsePermission": "We use your location to show the delivery route."
        }
      ]
    ]
  }
}
```

!!! info "Works in Expo Go"
    `expo-location`, `react-native-svg` and `react-native-gesture-handler` ship in Expo
    Go, so this subpath runs without a *development build*. You only need your own build
    to change the iOS permission messages (they go into the `Info.plist` generated at
    prebuild).

!!! tip "Gestures need a root"
    `LiveRouteMap` uses `react-native-gesture-handler`. `TempestProvider` (and
    `AppProviders`) already wrap the app in a `GestureHandlerRootView`. If you don't use
    those providers, wrap the root yourself.

## Types — `Coordinate`, `TrackPoint`, `GeoMarker`, `TravelEstimate`

| Type | Fields | Use |
| --- | --- | --- |
| `Coordinate` | `latitude`, `longitude` (WGS84 degrees) | Any point |
| `TrackPoint` | `Coordinate` + `timestamp` (epoch ms), `accuracy?` (m), `speed?` (m/s or `null`), `heading?` (degrees or `null`) | One trajectory sample |
| `GeoMarker` | `Coordinate` + `id?`, `label?`, `color?`, `radius?` (default `6`) | A pin on `TrajectoryMap` |
| `GeoBounds` | `minLatitude`, `maxLatitude`, `minLongitude`, `maxLongitude` | Bounding box |
| `TravelMode` | `'car' \| 'motorcycle' \| 'bus'` | Travel mode |
| `TravelEstimate` | `mode`, `distance_km`, `duration_minutes`, `source` (`'heuristic' \| 'osrm'`) | Estimate, snake_case so an API response deserializes straight into it |

And the validators:

| Function | What it does |
| --- | --- |
| `isValidLatitude(value)` | `true` for a finite number in `[-90, 90]` |
| `isValidLongitude(value)` | `true` for a finite number in `[-180, 180]` |
| `isCoordinate(value)` | *Type guard*: an object with a valid latitude and longitude |
| `clampLatitude(lat)` | Clamps into `[-90, 90]` |
| `normalizeLongitude(lon)` | Wraps across the antimeridian (`190` → `-170`) |

```tsx
import { Text } from 'react-native';

import {
  clampLatitude,
  isCoordinate,
  normalizeLongitude,
  type Coordinate,
  type TrackPoint,
  type TravelMode,
} from 'tempest-react-native-sdk/geo';

export function TypesExample() {
  const sp: Coordinate = { latitude: -23.5505, longitude: -46.6333 };
  const point: TrackPoint = { ...sp, timestamp: Date.now(), accuracy: 12, speed: 8.3, heading: 90 };
  const mode: TravelMode = 'car';
  const fromApi: unknown = JSON.parse('{"latitude": -5.09, "longitude": -42.8}');
  const valid = isCoordinate(fromApi);
  return (
    <Text>
      {point.timestamp} {mode} {String(valid)} {clampLatitude(95)} {normalizeLongitude(190)}
    </Text>
  );
}
```

!!! note "`speed` is in m/s"
    Multiply by `3.6` for km/h. The tracker returns `null` (never `-1` or `NaN`) when the
    device reports no speed or heading — iOS reports `-1` and the SDK normalizes it.

## Distance — `haversineKm`, `pathLengthKm`, `bearingDeg`

Pure math, no network, with the same Earth radius as the server (`EARTH_RADIUS_KM =
6371.0088`).

| Function | Returns |
| --- | --- |
| `haversineKm(origin, destination)` | Straight-line (great-circle) distance in km |
| `pathLengthKm(points)` | Sum of consecutive legs in km (`0` for 0 or 1 point) |
| `bearingDeg(origin, destination)` | Initial bearing in degrees, `[0, 360)`, 0 = north, clockwise |
| `toRadians(degrees)` | Degrees → radians |

```tsx
import { Text, View } from 'react-native';

import {
  bearingDeg,
  EARTH_RADIUS_KM,
  haversineKm,
  pathLengthKm,
  toRadians,
  type Coordinate,
} from 'tempest-react-native-sdk/geo';

const SP: Coordinate = { latitude: -23.5505, longitude: -46.6333 };
const RIO: Coordinate = { latitude: -22.9068, longitude: -43.1729 };

export function DistanceCard() {
  const straight = haversineKm(SP, RIO);
  const path = pathLengthKm([SP, { latitude: -23.2, longitude: -45 }, RIO]);
  const bearing = bearingDeg(SP, RIO);
  const oneDegree = EARTH_RADIUS_KM * toRadians(1);

  return (
    <View>
      <Text>Straight line: {straight.toFixed(1)} km</Text>
      <Text>Path: {path.toFixed(1)} km</Text>
      <Text>Initial bearing: {bearing.toFixed(0)}°</Text>
      <Text>1° of latitude ≈ {oneDegree.toFixed(1)} km</Text>
    </View>
  );
}
```

## Framing points — `boundingBox`, `boundsCenter`, `expandBounds`

| Function | What it does |
| --- | --- |
| `boundingBox(points)` | `GeoBounds` containing every point, or `null` for an empty list |
| `boundsCenter(bounds)` | Geometric center of the box |
| `expandBounds(bounds, ratio = 0.1)` | Grows the box by `ratio` of its own span on every side; a single-point box still gets a minimum margin |

```tsx
import { Text } from 'react-native';

import { boundingBox, boundsCenter, expandBounds, type Coordinate } from 'tempest-react-native-sdk/geo';

export function BoundsExample({ points }: { points: Coordinate[] }) {
  const box = boundingBox(points);
  if (!box) return <Text>No points yet.</Text>;
  const padded = expandBounds(box, 0.1);
  const center = boundsCenter(padded);
  return (
    <Text>
      Center: {center.latitude.toFixed(4)}, {center.longitude.toFixed(4)}
    </Text>
  );
}
```

!!! tip "Why `null`?"
    There is no box around no points. A zeroed box would drop the map at `(0, 0)`, in the
    middle of the Atlantic. Treat `null` as "no data yet".

## Offline estimate — `estimateTravel`

`estimateTravel(origin, destination, mode = 'car', options?)` makes no request:
straight-line distance × circuity factor, duration from an average speed adjusted per
mode. Returns a `TravelEstimate` with `source: 'heuristic'`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `circuityFactor` | `number` | `1.3` (`DEFAULT_CIRCUITY_FACTOR`) | How much longer the road is than the straight line |
| `carSpeedKmh` | `number` | `50` (`DEFAULT_CAR_SPEED_KMH`) | Average car speed |
| `modeDurationFactors` | `Partial<Record<TravelMode, number>>` | `DEFAULT_MODE_DURATION_FACTORS` (`car: 1`, `motorcycle: 0.95`, `bus: 1.6`) | Per-mode duration multiplier, merged over the defaults |

```tsx
import { Text, View } from 'react-native';

import {
  DEFAULT_MODE_DURATION_FACTORS,
  estimateTravel,
  type Coordinate,
} from 'tempest-react-native-sdk/geo';

const SP: Coordinate = { latitude: -23.5505, longitude: -46.6333 };
const RIO: Coordinate = { latitude: -22.9068, longitude: -43.1729 };

export function EstimateExample() {
  const car = estimateTravel(SP, RIO, 'car');
  const bus = estimateTravel(SP, RIO, 'bus');
  const tuned = estimateTravel(SP, RIO, 'car', { circuityFactor: 1.4, carSpeedKmh: 60 });
  return (
    <View>
      <Text>
        Car: {car.distance_km.toFixed(0)} km, {Math.round(car.duration_minutes)} min
      </Text>
      <Text>Bus: {Math.round(bus.duration_minutes)} min</Text>
      <Text>Tuned: {Math.round(tuned.duration_minutes)} min</Text>
      <Text>Bus factor: {DEFAULT_MODE_DURATION_FACTORS.bus}</Text>
    </View>
  );
}
```

!!! warning "Errors"
    `carSpeedKmh <= 0` or `circuityFactor <= 0` throws `RangeError`.

## Real route (opt-in) — `createOSRMBackend`

When you **host an OSRM** server and want the path along the streets, build a backend
with your server's URL. It is the only place in the subpath that makes a request, and
only after you create it.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `baseUrl` | `string` | — (required) | Your OSRM URL. There is no default on purpose |
| `fetch` | `typeof fetch` | `globalThis.fetch` | Swap it to test or to inject headers |
| `modeDurationFactors` | `Partial<Record<TravelMode, number>>` | SDK defaults | OSRM only has a car profile; motorcycle and bus scale that duration |

The result implements `RoutingBackend` (`route(origin, destination, { mode }) =>
Promise<TravelEstimate>`) with `source: 'osrm'`. To use Valhalla or GraphHopper,
implement that interface yourself.

```tsx
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import {
  createOSRMBackend,
  estimateTravel,
  type Coordinate,
  type RoutingBackend,
  type TravelEstimate,
} from 'tempest-react-native-sdk/geo';

const backend: RoutingBackend = createOSRMBackend({ baseUrl: 'https://osrm.my-company.com' });

export function RouteEstimate({ origin, destination }: { origin: Coordinate; destination: Coordinate }) {
  const [estimate, setEstimate] = useState<TravelEstimate | null>(null);

  useEffect(() => {
    let cancelled = false;
    backend
      .route(origin, destination, { mode: 'car' })
      .catch(() => estimateTravel(origin, destination, 'car'))
      .then((result) => {
        if (!cancelled) setEstimate(result);
      });
    return () => {
      cancelled = true;
    };
  }, [origin, destination]);

  if (!estimate) return <Text>Calculating…</Text>;
  return (
    <Text>
      {Math.round(estimate.duration_minutes)} min ({estimate.source})
    </Text>
  );
}
```

### Errors — `RoutingError`

Every `route()` failure rejects with `RoutingError`, so you tell the cases apart with
`instanceof` and read the fields instead of parsing the message:

| Situation | `status` | `code` | `cause` |
| --- | --- | --- | --- |
| Network failure (no response) | `undefined` | — | original `fetch` error |
| Non-2xx response (OSRM sends `NoRoute` as a 400; a proxy's HTML page included) | HTTP | OSRM `code`, if the body has one | — |
| Body that isn't JSON | HTTP | — | parse error |
| 2xx without a route (`code` other than `Ok`) | HTTP | OSRM `code` | — |

```tsx
import { createOSRMBackend, estimateTravel, RoutingError, type Coordinate } from 'tempest-react-native-sdk/geo';

const backend = createOSRMBackend({ baseUrl: 'https://osrm.my-company.com' });

export async function routeOrEstimate(origin: Coordinate, destination: Coordinate) {
  try {
    return await backend.route(origin, destination, { mode: 'car' });
  } catch (error) {
    if (error instanceof RoutingError && error.code === 'NoRoute') {
      return null;
    }
    return estimateTravel(origin, destination, 'car');
  }
}
```

!!! tip "No route is not the same as server down"
    `code === 'NoRoute'` says the points aren't connected by streets: a straight-line
    estimate would mislead the user. `status === undefined` (network) or `status >= 500`
    are transient, and falling back to `estimateTravel` keeps the screen useful.

## Current position — `useGeolocation`

Reads the position once (or watches it, with `watch`) and returns the same
`GeolocationState` as the web SDK: `{ loading, error, coords, timestamp }`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `enableHighAccuracy` | `boolean` | `false` | `Accuracy.High` instead of `Accuracy.Balanced` |
| `maximumAge` | `number` (ms) | — | Accept the last known position up to this age before reading again |
| `timeout` | `number` (ms) | — | Give up the one-shot read after this (`POSITION_TIMEOUT`) |
| `watch` | `boolean` | `false` | Watch the position instead of reading once |
| `disabled` | `boolean` | `false` | Turn the hook off without unmounting |

`coords` has `latitude`, `longitude`, `accuracy`, `altitude`, `altitudeAccuracy`,
`heading` and `speed` — everything except latitude/longitude can be `null`. `error.code`
is a `GeolocationErrorCode`, the same type as `PositionTrackerError.code`; compare it with
the constants:

| Constant | Value | When |
| --- | --- | --- |
| `POSITION_PERMISSION_DENIED` | `1` | Permission denied |
| `POSITION_UNAVAILABLE` | `2` | Position unavailable, or `expo-location` not installed |
| `POSITION_TIMEOUT` | `3` | The one-shot read exceeded `timeout` |

```tsx
import { Linking, Text } from 'react-native';

import { POSITION_PERMISSION_DENIED, useGeolocation } from 'tempest-react-native-sdk/geo';
import { Button } from 'tempest-react-native-sdk/ui';

export function WhereAmI() {
  const { loading, error, coords } = useGeolocation({ enableHighAccuracy: true, timeout: 10_000 });

  if (loading) return <Text>Locating…</Text>;
  if (error?.code === POSITION_PERMISSION_DENIED) {
    return <Button label="Open settings" onPress={() => void Linking.openSettings()} />;
  }
  if (error) return <Text>Could not read the position: {error.message}</Text>;
  if (!coords) return null;

  return (
    <Text>
      {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
      {coords.accuracy !== null ? ` (±${Math.round(coords.accuracy)} m)` : ''}
    </Text>
  );
}
```

With `watch`, the state updates on every reading:

```tsx
import { Text } from 'react-native';

import { useGeolocation } from 'tempest-react-native-sdk/geo';

export function LiveSpeed() {
  const { coords } = useGeolocation({ watch: true });
  const kmh = coords?.speed != null ? coords.speed * 3.6 : null;
  return <Text>{kmh !== null ? `${kmh.toFixed(0)} km/h` : '—'}</Text>;
}
```

!!! info "Difference from the web"
    The browser prompts on its own; here the hook calls
    `requestForegroundPermissionsAsync` before reading, and a refusal becomes
    `POSITION_PERMISSION_DENIED`.
    `coords.accuracy` can be `null` (the web always reports it). Only the foreground
    permission is requested: `watch` stops receiving updates while the app is in the
    background.

## Recording a trajectory — `usePositionTracker`

Records a live trajectory, filters GPS jitter while standing still and accumulates the
distance. The watch is torn down when the component unmounts.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `autoStart` | `boolean` | `false` | Start recording on mount |
| `minDistanceKm` | `number` | `0.005` (5 m) | Drop readings closer than this to the last kept point |
| `maxPoints` | `number` | `Infinity` | Keep only the N most recent points (the distance still covers the whole run) |
| `positionOptions` | `expo-location` `LocationOptions` | `{ accuracy: Accuracy.High }` | Forwarded to `watchPositionAsync` |
| `onPoint` | `(point: TrackPoint) => void` | — | Called for every kept point |
| `onError` | `(error: PositionTrackerError) => void` | — | Called on every error |

| Return | Type | Description |
| --- | --- | --- |
| `points` | `readonly TrackPoint[]` | Trajectory (newest last) |
| `lastPoint` | `TrackPoint \| null` | Latest point |
| `distanceKm` | `number` | Total distance |
| `status` | `'idle' \| 'tracking' \| 'error'` | Tracker status |
| `lastError` | `PositionTrackerError \| null` | Error behind the `'error'` status |
| `isTracking` | `boolean` | `status === 'tracking'` |
| `start` / `stop` / `clear` | `() => void` | Start (asks for permission first), pause keeping the points, reset |

```tsx
import { Text, View } from 'react-native';

import { POSITION_PERMISSION_DENIED, TrajectoryMap, usePositionTracker } from 'tempest-react-native-sdk/geo';
import { Button } from 'tempest-react-native-sdk/ui';

export function RunScreen() {
  const { points, lastPoint, distanceKm, isTracking, lastError, start, stop, clear } =
    usePositionTracker({ minDistanceKm: 0.01, maxPoints: 2000 });

  return (
    <View style={{ gap: 12, padding: 16 }}>
      <TrajectoryMap points={points} current={lastPoint} height={320} />
      <Text>{distanceKm.toFixed(2)} km</Text>
      {lastError?.code === POSITION_PERMISSION_DENIED ? (
        <Text>Allow location access in the device settings.</Text>
      ) : null}
      <Button label={isTracking ? 'Pause' : 'Start'} onPress={isTracking ? stop : start} />
      <Button label="Reset" variant="secondary" onPress={clear} />
    </View>
  );
}
```

### Errors: `POSITION_PERMISSION_DENIED` and `POSITION_UNAVAILABLE`

`PositionTrackerError` is a `{ code, message }` object (not a class — don't use
`instanceof`). Compare `code` with the constants:

| Constant | Value | When | Recovers on its own? |
| --- | --- | --- | --- |
| `POSITION_PERMISSION_DENIED` | `1` | The user denied the permission | No: the tracker stops; call `start()` again once the user grants it |
| `POSITION_UNAVAILABLE` | `2` | Lost signal or device failure | Yes: the watch stays alive and the next reading moves the status back to `'tracking'` |
| `POSITION_UNAVAILABLE` | `2` | `expo-location` not installed | No: install the peer and rebuild the app |

The tracker never reports `POSITION_TIMEOUT`: a watch has no deadline.

!!! warning "Options are read once"
    The hook reads its options on mount. Changing `minDistanceKm` mid-recording has no
    effect — rebuilding the tracker would lose the trajectory. `onPoint` and `onError` are
    always read from the latest render.

!!! info "Difference from the web"
    `positionOptions` takes `expo-location`'s `LocationOptions` (`accuracy`,
    `timeInterval`, `distanceInterval`), not the browser's `PositionOptions`. `start()`
    asks for permission first, so the watch begins asynchronously.

### Imperative version — `createPositionTracker`

Outside React (in a store, in a service), use the factory. It takes the hook's options
(minus `autoStart`) plus `onUpdate(points)` and `onStatusChange(status)`, and returns
`{ start, stop, clear, points, distanceKm, status, lastError }` with live getters.

```tsx
import { useEffect, useRef } from 'react';
import { Text } from 'react-native';
import * as Location from 'expo-location';

import { createPositionTracker, type TrackPoint } from 'tempest-react-native-sdk/geo';

export function useDeliveryTracker(onPoint: (point: TrackPoint) => void) {
  const trackerRef = useRef(
    createPositionTracker({
      minDistanceKm: 0.02,
      positionOptions: { accuracy: Location.Accuracy.Balanced, timeInterval: 5000 },
      onPoint,
      onError: (error) => console.warn(error.code, error.message),
    })
  );
  useEffect(() => {
    const tracker = trackerRef.current;
    tracker.start();
    return () => tracker.stop();
  }, []);
  return trackerRef.current;
}

export function TrackerUser() {
  const tracker = useDeliveryTracker((point) => console.log(point.latitude, point.longitude));
  return <Text>{tracker.status}</Text>;
}
```

!!! note "Getters don't re-render"
    `tracker.status` and `tracker.points` are read on demand; a change does not trigger a
    render. For reactive UI, use `usePositionTracker` or store the value in state from
    `onStatusChange`.

## Trajectory map — `TrajectoryMap`

Draws the trajectory as an SVG in Web Mercator projection, auto-fit to the points and
markers, with an optional grid and scale bar. Without `tileUrl`, it makes no request at
all.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `points` | `readonly Coordinate[]` | — | Ordered trajectory |
| `current` | `Coordinate \| null` | — | "Current position" marker |
| `height` | `number` | `320` | Height in px (the width comes from layout) |
| `padding` | `number` | `24` | Inner padding in px |
| `showGrid` | `boolean` | `true` | Reference grid when there are no tiles |
| `showScale` | `boolean` | `true` | Scale bar |
| `strokeColor` | `string` | theme primary color | Line color |
| `tileUrl` | `string` | — | `{z}/{x}/{y}` template of a tile server **you** host |
| `tileAttribution` | `string` | — | Attribution shown over the tiles |
| `tileMaxZoom` | `number` | `19` | Server's highest zoom |
| `label` | `string` | `'Trajetória'` | Accessible name of the map |
| `emptyLabel` | `string` | `'Sem pontos de trajetória ainda.'` | Text with no points |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the default texts (`tempest.trajectoryMap.*`). English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `markers` | `readonly GeoMarker[]` | — | Extra pins, included in the auto-fit |
| `onMarkerClick` | `(marker, index) => void` | — | Pin press; each pin becomes a 44 px button |
| `style` | `StyleProp<ViewStyle>` | — | Container style |

```tsx
import { useState } from 'react';
import { Text, View } from 'react-native';

import { TrajectoryMap, type Coordinate, type GeoMarker } from 'tempest-react-native-sdk/geo';

const STOPS: GeoMarker[] = [
  { id: 'pickup', latitude: -23.5505, longitude: -46.6333, label: 'Pickup', color: '#16a34a' },
  { id: 'dropoff', latitude: -23.5614, longitude: -46.6559, label: 'Drop-off', radius: 8 },
];

export function DeliveryMap({ points }: { points: Coordinate[] }) {
  const [selected, setSelected] = useState<GeoMarker | null>(null);
  return (
    <View>
      <TrajectoryMap
        points={points}
        markers={STOPS}
        onMarkerClick={(marker) => setSelected(marker)}
        height={280}
        showGrid={false}
        label="Delivery route"
        tileUrl="https://tiles.my-company.com/{z}/{x}/{y}.png"
        tileAttribution="© OpenStreetMap"
        tileMaxZoom={18}
      />
      {selected ? <Text>Selected: {selected.label}</Text> : null}
    </View>
  );
}
```

!!! info "Difference from the web"
    `className` becomes `style`, and the width comes from `onLayout` (600 px until the
    first layout) instead of a `ResizeObserver`. With no points, the map shows the fixed
    PT-BR text "Sem pontos de trajetória ainda.".

!!! tip "Accessibility"
    Without `onMarkerClick`, the map is an image named by `label`. With it, it becomes a
    region and each pin a button named by the marker's `label` — give every marker a
    `label`. The default `label` is PT-BR; pass your own in other languages.

## Projection — `projectMercator`, `unprojectMercator`, `fitProjection`

To draw your own geographic chart with `react-native-svg`:

| Function | What it does |
| --- | --- |
| `projectMercator(coord)` | Coordinate → unit Web Mercator plane `{ x, y }` in `[0, 1]` (`y` grows south) |
| `unprojectMercator(point)` | Inverse: unit plane → coordinate |
| `fitProjection(bounds, width, height, { padding = 16 })` | `FittedProjection` with `project(coord) => PixelPoint`, `scale`, `width`, `height`, keeping the aspect ratio |

```tsx
import { Text } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import {
  boundingBox,
  expandBounds,
  fitProjection,
  projectMercator,
  unprojectMercator,
  type Coordinate,
} from 'tempest-react-native-sdk/geo';

export function MiniPlot({ points }: { points: Coordinate[] }) {
  const width = 240;
  const height = 160;
  const box = boundingBox(points);
  if (!box) return null;
  const { project } = fitProjection(expandBounds(box), width, height, { padding: 8 });
  const line = points
    .map(project)
    .map((p) => `${p.x},${p.y}`)
    .join(' ');
  const last = project(points[points.length - 1]);

  return (
    <Svg width={width} height={height}>
      <Polyline points={line} fill="none" stroke="#2563eb" strokeWidth={3} />
      <Circle cx={last.x} cy={last.y} r={5} fill="#2563eb" />
    </Svg>
  );
}

export function MercatorRoundTrip() {
  const xy = projectMercator({ latitude: -23.55, longitude: -46.63 });
  const back = unprojectMercator(xy);
  return <Text>{back.latitude.toFixed(2)}</Text>;
}
```

Latitude is clamped to ±85.05° before projecting (the tile-map limit).

## Live trip — `LiveRouteMap`

A trip-tracking map: dashed planned route, solid traveled trail, vehicle that glides between positions with
heading, pickup points that open a panel on tap, "follow" mode and a **Recenter** button.
Drawn with `react-native-svg` and `react-native-gesture-handler`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `route` | `readonly Coordinate[]` | — | Planned route (dashed); defines the initial framing |
| `trail` | `readonly RoadFix[]` | — | Path already traveled (solid) |
| `vehicle` | `LiveVehicle \| null` | — | Vehicle; absent or `null` hides it |
| `markers` | `readonly LiveRouteMarker[]` | `[]` | Origin, stops and destination; included in the framing |
| `follow` | `boolean` | `false` | Keep the vehicle in sight, panning only when it nears an edge |
| `panEnabled` | `boolean` | `true` | Drag to pan the map |
| `etaLabel` | `string` | — | Text politely announced to screen readers (e.g. ETA) |
| `height` | `number` | `360` | Height in px |
| `padding` | `number` | `32` | Margin of the initial framing |
| `label` | `string` | `'Mapa da viagem'` | Accessible name of the region |
| `recenterLabel` | `string` | `'Recentralizar'` | Text of the button that resumes following after a drag |
| `closeLabel` | `string` | `'Fechar'` | Close button of a marker panel. On Android, system back also closes it |
| `kindLabels` | `Partial<Record<LiveRouteMarkerKind, string>>` | `origem`, `parada`, `destino` | Spoken name per kind |
| `visitedLabel` | `string` | `'visita concluída'` | Accessible suffix of a `visited` marker |
| `emptyLabel` | `string` | `'Sem rota para mostrar ainda.'` | Text with no points |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the default texts (`tempest.liveRouteMap.*`); `kindLabels` merges key by key. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `markerScale` | `number` | `1` | Glyph size multiplier (hit target stays ≥ 44 px) |
| `animationMs` | `number` | `600` | Duration of the vehicle glide between two positions. `0` jumps |
| `showScale` | `boolean` | `true` | Scale bar |
| `tileUrl` / `tileAttribution` / `tileMaxZoom` | `string` / `string` / `number` | — / — / `19` | Tiles from your own server |
| `onMarkerOpenChange` | `(id: string \| null) => void` | — | A marker panel opened (`id`) or closed (`null`, Android back included) |
| `roads` | `RoadGraph<E>` | — | Road graph: draws the streets and snaps vehicle and trail onto them |
| `onMatch` | `(match: MatchedFix<E> \| null) => void` | — | Each new snapped vehicle position (only with `roads`) |
| `style` | `StyleProp<ViewStyle>` | — | Container style |

!!! tip "Default labels are PT-BR"
    `label`, `recenterLabel`, `closeLabel`, `kindLabels` and `visitedLabel` default to
    Portuguese. In an English app, pass all of them.

`LiveRouteMarker`: `id`, `label`, `latitude`, `longitude` and optional `kind`
(`'origin' | 'stop' | 'destination'`, default `'stop'`), `badge` (number on the glyph),
`emphasis` (1.4× and a halo), `glyphText` (text inside the glyph), `icon` (24×24 SVG),
`content` (panel on tap) and `visited` (muted color + `visitedLabel`).

`LiveVehicle`: `position` (`RoadFix`, optional `timestamp`), `heading` (degrees),
`label` (default `'Veículo'`), `stale` (outdated position: muted, no halo) and
`staleLabel` (default `'posição desatualizada'`).

```tsx
import { useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';

import {
  LiveRouteMap,
  LiveRouteMapLegend,
  type Coordinate,
  type LiveRouteMarker,
  type TrackPoint,
} from 'tempest-react-native-sdk/geo';

const ROUTE: Coordinate[] = [
  { latitude: -23.5505, longitude: -46.6333 },
  { latitude: -23.553, longitude: -46.6371 },
  { latitude: -23.5558, longitude: -46.6406 },
];

const MARKERS: LiveRouteMarker[] = [
  { id: 'origin', ...ROUTE[0], label: 'Sé Square', kind: 'origin', badge: 3, visited: true },
  {
    id: 'pickup',
    ...ROUTE[1],
    label: 'Your pickup',
    kind: 'stop',
    emphasis: true,
    glyphText: '1',
    content: <Text>Arriving in about 4 min.</Text>,
  },
  { id: 'destination', ...ROUTE[2], label: 'Luz Station', kind: 'destination' },
];

export function TripScreen({ position, heading, updatedAt }: { position: Coordinate; heading: number; updatedAt: number }) {
  const [trail, setTrail] = useState<TrackPoint[]>([]);
  useEffect(() => {
    setTrail((prev) => [...prev, { ...position, timestamp: updatedAt }]);
  }, [position, updatedAt]);
  const stale = Date.now() - updatedAt > 60_000;

  return (
    <ScrollView contentContainerStyle={{ gap: 12, padding: 16 }}>
      <LiveRouteMap
        route={ROUTE}
        trail={trail}
        markers={MARKERS}
        vehicle={{
          position: { ...position, timestamp: updatedAt },
          heading,
          label: 'Bus 42',
          stale,
          staleLabel: 'position out of date',
        }}
        follow
        panEnabled={false}
        height={300}
        label="Trip map"
        recenterLabel="Recenter"
        closeLabel="Close"
        kindLabels={{ origin: 'origin', stop: 'stop', destination: 'destination' }}
        visitedLabel="visit done"
        etaLabel="Arriving in 6 minutes"
        onMarkerOpenChange={(id) => console.log('panel', id)}
      />
      <LiveRouteMapLegend
        label="Map legend"
        items={[
          { symbol: 'origin', label: 'Origin' },
          { symbol: 'stop', label: 'Your pickup', emphasis: true, glyphText: '1' },
          { symbol: 'destination', label: 'Destination' },
          { symbol: 'vehicle', label: 'Bus' },
          { symbol: 'badge', label: 'Passengers boarding', badge: 3 },
          { symbol: 'route', label: 'Planned route' },
          { symbol: 'trail', label: 'Traveled path' },
        ]}
      />
    </ScrollView>
  );
}
```

!!! warning "`panEnabled={false}` inside a `ScrollView`"
    Dragging the map competes with vertical scrolling: the user tries to scroll the screen
    and ends up moving the map. Inside a `ScrollView` (as above), turn dragging off.
    Outside one, keep the default `true`.

!!! tip "Follow and recenter"
    With `follow`, dragging the map pauses following and shows the **Recenter** button
    (`recenterLabel`). Tapping it resumes following the vehicle.

!!! info "Difference from the web"
    There are no CSS variables: colors come from the theme's semantic tokens (`useTheme`).
    `etaLabel` becomes a live region (`accessibilityLiveRegion="polite"`) on Android and a
    VoiceOver announcement on iOS. With no route, markers or vehicle, the map shows the
    PT-BR text "Sem rota para mostrar ainda.".

!!! info "Glyph colors"
    Each fill has its own ink, as on the web: origin `successFg` with the glyph in
    `surface`, stop `infoSolid` / `infoOnSolid`, destination `dangerSolid` /
    `dangerOnSolid`, visited `textSecondary` with the glyph in `surface`, and the count
    badge `neutralSolid` / `neutralOnSolid`. `glyphText` clears 4.5:1 over all of them in
    both themes. The stale vehicle uses `textSecondary` too.

!!! info "The vehicle glides"
    On each new position the vehicle glides there for `animationMs` (600 ms by default),
    turning its heading along the shortest arc. With "Reduce motion" on in the system
    (iOS/Android) it jumps straight there, with nothing for you to do; `animationMs={0}`
    turns it off for everyone. The animation runs on the JS thread and doesn't need
    `react-native-reanimated`.

!!! tip "Android back closes the panel"
    With a marker panel open, the Android back button/gesture closes the panel (and calls
    `onMarkerOpenChange(null)`) instead of leaving the screen. With the panel closed, back
    goes to the navigator as usual.

### Legend — `LiveRouteMapLegend`

Draws the same glyphs and colors as the map. Without `items`, it shows the six default
entries in the resolved language (pt-BR: Origem, Parada, Destino, Veículo, Rota planejada,
Trajeto percorrido).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly LiveRouteLegendItem[]` | 6 entries in the resolved language | Entries in order |
| `markerScale` | `number` | `1` | Use the map's value |
| `label` | `string` | `'Legenda do mapa'` | Accessible name (it is a list) |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the default entries and `label` (`tempest.liveRouteMap.legend.*`). English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `style` | `StyleProp<ViewStyle>` | — | Container style |

Each `LiveRouteLegendItem` has a `symbol` (`'origin' | 'stop' | 'destination' |
'vehicle' | 'route' | 'trail' | 'badge'`), a `label` and, optionally, `emphasis`,
`glyphText`, `icon`, `visited`, `stale` and `badge` (default `1`) to match what the map
shows.

## Snapping to streets (map-matching)

GPS is off by a few metres. Snapping each reading to the nearest street fails exactly
where it matters: on a parallel street a few metres away or on the wrong side of an
intersection. The SDK implements the hidden Markov model of Newson & Krumm (2009): each
reading's candidates are the nearby streets, and the most likely sequence wins — a street
the vehicle could not have reached in one second loses to the one it is driving on.

Everything runs on the device, with no network, over a road graph **you** provide.

### The graph — `createRoadGraph`

`createRoadGraph({ nodes, edges, twoWay? })` takes the nodes (coordinates) and the edges
(`from`/`to` are **indices** into `nodes`) and builds a spatial index (50 m grid) and the
adjacency. Build it once per region and reuse it: building is the expensive part.

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `nodes` | `readonly Coordinate[]` | — | Network vertices |
| `edges` | `readonly E[]` (`E extends RoadEdge`) | — | Segments; any extra field of yours (`id`, name, speed limit) comes back untouched in results |
| `twoWay` | `boolean` | `false` | Default for edges without their own `twoWay` |

`RoadEdge` is `{ from: number; to: number; twoWay?: boolean }`. A street drawn as a
polyline becomes several edges, one per pair of consecutive vertices. The result
(`RoadGraph<E>`) exposes `nodes`, `edges` and `directedEdgeCount`.

!!! warning "Errors and limits"
    A node that is not a finite coordinate, or an edge pointing to a missing index, throws
    `RangeError`. Graphs that cross the antimeridian are not supported — split them.

### Recorded trace — `matchToRoads`

`matchToRoads(fixes, graph, options?)` processes the whole trace at once (synchronously).
Readings are `RoadFix` (`Coordinate` + `timestamp?`); a `TrackPoint` works as is.

| Result | Type | Description |
| --- | --- | --- |
| `matches` | `(MatchedFix<E> \| null)[]` | One per reading, same order; `null` when no street is in reach |
| `routes` | `MatchedRoute<E>[]` | The driven path, one per unbroken run, including the streets between readings |
| `breaks` | `number` | How many times the chain broke and restarted |
| `dropped` | `number` | Readings skipped by `minSpacingM` (with `inferred: true`) |
| `unmatched` | `number` | Readings with no street within `radiusM` |

`MatchedFix` carries `edge` (your edge), `edgeIndex`, `reversed`, `point` (the reading
projected onto the street), `distanceM`, `offsetM` and `inferred`.

```tsx
import { useMemo } from 'react';
import { Text, View } from 'react-native';

import {
  createRoadGraph,
  matchToRoads,
  ROAD_MATCH_DEFAULTS,
  type RoadEdge,
  type TrackPoint,
} from 'tempest-react-native-sdk/geo';

interface Street extends RoadEdge {
  id: string;
  name: string;
}

const graph = createRoadGraph<Street>({
  nodes: [
    { latitude: -5.09, longitude: -42.8 },
    { latitude: -5.09, longitude: -42.79 },
    { latitude: -5.08, longitude: -42.79 },
  ],
  edges: [
    { from: 0, to: 1, twoWay: true, id: 'way/1', name: 'Av. Frei Serafim' },
    { from: 1, to: 2, id: 'way/2', name: 'Rua Areolino de Abreu' },
  ],
});

export function MatchedTrip({ fixes }: { fixes: TrackPoint[] }) {
  const result = useMemo(() => matchToRoads(fixes, graph, { sigmaM: 10 }), [fixes]);
  const streets = result.routes.flatMap((route) => route.edges.map((step) => step.edge.name));
  return (
    <View>
      <Text>Streets: {streets.join(' → ')}</Text>
      <Text>
        Breaks: {result.breaks} · no street: {result.unmatched} · dropped: {result.dropped}
      </Text>
      <Text>Default σ: {ROAD_MATCH_DEFAULTS.sigmaM} m</Text>
    </View>
  );
}
```

### Tuning the model — `ROAD_MATCH_DEFAULTS`

The defaults were measured on 100 real drives (~247k readings at ~1 Hz) and live in
`ROAD_MATCH_DEFAULTS` (a frozen object).

| Option | Default | Description |
| --- | --- | --- |
| `sigmaM` | `7` | GPS noise (standard deviation, m) |
| `betaM` | `3` | Transition scale (m); smaller punishes detours harder |
| `radiusM` | `200` | Streets farther than this are not candidates |
| `maxCandidates` | `16` | Maximum candidate streets per reading |
| `minSpacingM` | `2 * sigmaM` | A reading closer than this to the previous one skips the model |
| `maxDetourM` | `100` | Maximum gap between network and straight-line distance (m) |
| `detourPerSecondM` | `2` | Extra detour per second between readings with `timestamp`; `0` turns it off |
| `maxIntervalS` | `60` | Intervals longer than this grant no more slack |

!!! tip "Sparse source: send the `timestamp`"
    With one reading every 5–30 s, the vehicle turns corners between readings and the
    chain breaks. With a `timestamp` on every reading, the slack grows with the interval
    (`detourPerSecondM`) and the trace stays chained.

An out-of-range option throws `RangeError`; a `graph` that did not come from
`createRoadGraph` throws `TypeError`.

### Live — `createRoadMatcher`

The same model, one reading at a time. `push(fix)` returns `{ index, current, committed }`:
`current` is the best guess right now (good for drawing the vehicle, it may change) and
`committed` holds the readings that became final. A reading becomes final once `lag`
newer readings have "voted" on it (default `ROAD_MATCHER_DEFAULT_LAG = 5`; `0` commits at
once). `flush()` commits whatever is pending and starts a new chain; `breaks`, `dropped`
and `unmatched` (readings with no street within `radiusM`, as in `matchToRoads`) are live
counters.

```tsx
import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';

import {
  createRoadGraph,
  createRoadMatcher,
  type MatchedFix,
  type RoadEdge,
  type TrackPoint,
} from 'tempest-react-native-sdk/geo';

interface Street extends RoadEdge {
  name: string;
}

const graph = createRoadGraph<Street>({
  nodes: [
    { latitude: -5.09, longitude: -42.8 },
    { latitude: -5.09, longitude: -42.79 },
  ],
  edges: [{ from: 0, to: 1, twoWay: true, name: 'Av. Frei Serafim' }],
});

export function useSnappedVehicle(fix: TrackPoint | null) {
  const matcherRef = useRef(createRoadMatcher(graph, { lag: 3 }));
  const [snapped, setSnapped] = useState<MatchedFix<Street> | null>(null);
  useEffect(() => {
    if (!fix) return;
    const { current, committed } = matcherRef.current.push(fix);
    setSnapped(current);
    for (const { index, match } of committed) {
      console.log('fix', index, 'final on', match?.edge.name ?? 'no street');
    }
  }, [fix]);
  return snapped;
}

export function SnappedLabel({ fix }: { fix: TrackPoint | null }) {
  const snapped = useSnappedVehicle(fix);
  return <Text>{snapped ? snapped.edge.name : '—'}</Text>;
}
```

!!! note "What the live matcher doesn't do"
    A committed reading is never revised, and the streets **between** readings are not
    rebuilt. For the full path, run `matchToRoads` on the finished trace.

### On the map — the `roads` prop

The shortest way: hand the graph to `LiveRouteMap`. It draws the streets, snaps vehicle
and trail onto them and reports each snap in `onMatch`.

```tsx
import { useState } from 'react';
import { Text, View } from 'react-native';

import {
  createRoadGraph,
  LiveRouteMap,
  type RoadEdge,
  type TrackPoint,
} from 'tempest-react-native-sdk/geo';

interface Street extends RoadEdge {
  name: string;
}

const graph = createRoadGraph<Street>({
  nodes: [
    { latitude: -5.09, longitude: -42.8 },
    { latitude: -5.09, longitude: -42.79 },
  ],
  edges: [{ from: 0, to: 1, twoWay: true, name: 'Av. Frei Serafim' }],
});

export function LiveOnRoads({ vehicle }: { vehicle: TrackPoint }) {
  const [street, setStreet] = useState<string>('—');
  return (
    <View>
      <LiveRouteMap
        route={graph.nodes}
        vehicle={{ position: vehicle, heading: vehicle.heading }}
        roads={graph}
        onMatch={(match) => setStreet(match?.edge.name ?? 'off the network')}
        follow
      />
      <Text>Current street: {street}</Text>
    </View>
  );
}
```

!!! tip "Where the graph comes from"
    From your backend: an OpenStreetMap excerpt (or vector tiles) serialized as
    `{ nodes, edges }` for the trip's region. The SDK downloads nothing on its own.

## Location soft ask

`useGeolocation({ prompt: true })` and `usePositionTracker({ prompt: true })` (with a
`ModalsProvider`), or `createPositionTracker({ prompt: ask })` with the `ask` of
`usePermissionPrompt`, show the SDK's styled modal before the system dialog. "Not now"
does not call the system and arrives as `POSITION_PERMISSION_DENIED`. An object instead
of `true` takes the prompt options (`title`, `rationale`, `presentation`...). Without
`prompt`, nothing changes. Details in [Asking permission with context](../tutorial/permission-prompt.md).

## Recap

- `expo-location` is only loaded when you read the position; the pure helpers work without
  it. Maps use `react-native-svg` and `react-native-gesture-handler`. Everything runs in
  Expo Go.
- Pure, offline math: `haversineKm`, `pathLengthKm`, `bearingDeg`, `boundingBox`,
  `expandBounds`, `estimateTravel`. Network only in `createOSRMBackend`, with your URL.
- `useGeolocation` reads the position; `usePositionTracker` / `createPositionTracker`
  record the trajectory. Errors are `{ code, message }` objects: `POSITION_PERMISSION_DENIED`
  (terminal), `POSITION_UNAVAILABLE` (lost signal, recovers on its own) and, in the hook
  only, `POSITION_TIMEOUT`.
- `TrajectoryMap` draws the trajectory; `LiveRouteMap` + `LiveRouteMapLegend` follow a
  live trip. Inside a `ScrollView`, use `panEnabled={false}`.
- `createRoadGraph` + `matchToRoads` (finished trace) or `createRoadMatcher` / `roads`
  (live) snap GPS to the streets with no network.
