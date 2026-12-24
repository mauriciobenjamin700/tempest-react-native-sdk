import type * as Location from 'expo-location';

import type { PermissionPromptGate } from '../permissions/promptTypes';

import { haversineKm } from './distance';
import { requestLocationPermission } from './location-permission';
import { locationModule } from './location-runtime';
import {
  type GeolocationErrorCode,
  POSITION_PERMISSION_DENIED,
  POSITION_UNAVAILABLE,
} from './position-error';
import type { TrackPoint } from './types';

/**
 * Lifecycle status of a {@link PositionTracker}.
 *
 * `"error"` is not necessarily final: after a lost signal the watch stays alive
 * and the next reading moves the status back to `"tracking"`. Only a refused
 * permission is terminal until `start()` is called again.
 */
export type TrackerStatus = 'idle' | 'tracking' | 'error';

/**
 * Error reported by the tracker. Mirrors the shape of the browser's
 * `GeolocationPositionError` (`code` 1 = permission denied, 2 = unavailable) so
 * code written against the web SDK keeps branching on `code === 1`.
 */
export interface PositionTrackerError {
  /**
   * {@link POSITION_PERMISSION_DENIED} for a refused permission (terminal),
   * {@link POSITION_UNAVAILABLE} for a lost signal or a missing
   * `expo-location`. Same type as `GeolocationError.code` of `useGeolocation`.
   */
  code: GeolocationErrorCode;
  /** Human-readable reason from the platform. */
  message: string;
}

/**
 * Normalize an optional numeric reading.
 *
 * @param value - The raw `speed` or `heading`.
 * @returns The value when finite and not negative, `null` otherwise — iOS
 * reports `-1` for an unknown heading or speed.
 */
function finiteOrNull(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

/** Options for {@link createPositionTracker}. */
export interface CreatePositionTrackerOptions {
  /**
   * Discard a new sample when it is closer than this (in km) to the last kept
   * point — filters GPS jitter while standing still. Default: `0.005` (5 m).
   */
  minDistanceKm?: number;
  /** Cap the retained trajectory to the most recent N points. Default: `Infinity`. */
  maxPoints?: number;
  /**
   * Forwarded to `expo-location`'s `watchPositionAsync`. Native divergence: the
   * web SDK takes the browser `PositionOptions` here; on Android/iOS/web this is
   * `LocationOptions` (`accuracy`, `timeInterval`, `distanceInterval`).
   * Default: `{ accuracy: Accuracy.High }`.
   *
   * `expo-location` is loaded on `start()`, not at import: without it the
   * tracker reports {@link POSITION_UNAVAILABLE} instead of breaking the
   * import of `/geo`.
   */
  positionOptions?: Location.LocationOptions;
  /** Called with the full trajectory each time a point is added. */
  onUpdate?: (points: readonly TrackPoint[]) => void;
  /** Called once for every reading the tracker keeps, after the jitter filter. */
  onPoint?: (point: TrackPoint) => void;
  /** Called on every error, including a refused permission. */
  onError?: (error: PositionTrackerError) => void;
  /**
   * Native addition: show the styled pre-permission prompt before the system
   * dialog (the `ask` of `usePermissionPrompt`, alone or with prompt options).
   * "Agora não" is a refused permission ({@link POSITION_PERMISSION_DENIED})
   * and the system is not asked. Omitted: the system dialog directly.
   */
  prompt?: PermissionPromptGate;
  /** Called whenever the status changes. */
  onStatusChange?: (status: TrackerStatus) => void;
}

/** Imperative controller returned by {@link createPositionTracker}. */
export interface PositionTracker {
  /** Ask for the foreground permission (once) and begin watching. No-op if already tracking. */
  start: () => void;
  /** Stop watching. Retains the recorded trajectory. */
  stop: () => void;
  /** Stop and discard the recorded trajectory. */
  clear: () => void;
  /** Snapshot of the recorded trajectory (newest last). */
  readonly points: readonly TrackPoint[];
  /** Total distance of the recorded trajectory in kilometers. */
  readonly distanceKm: number;
  /** Current tracker status. */
  readonly status: TrackerStatus;
  /** The error behind the current `"error"` status, or `null`. */
  readonly lastError: PositionTrackerError | null;
}

/**
 * Record a live GPS trajectory with `expo-location` (Android, iOS and web).
 * Framework-free — {@link usePositionTracker} wraps it for React.
 *
 * Same contract as the web SDK: jitter is filtered by `minDistanceKm`, the
 * distance covers the full run even when `maxPoints` trims the array, a lost
 * signal recovers on the next reading, and a refused permission is terminal.
 * Native divergence: `start()` first requests the foreground location
 * permission, so the watch begins asynchronously; the permission strings live
 * in the `expo-location` config plugin of `app.json`.
 *
 * @param options - Filtering, retention and callbacks.
 * @returns A controller with `start`/`stop`/`clear` and live getters.
 */
export function createPositionTracker(options: CreatePositionTrackerOptions = {}): PositionTracker {
  const {
    minDistanceKm = 0.005,
    maxPoints = Infinity,
    positionOptions,
    onUpdate,
    onPoint,
    onError,
    onStatusChange,
    prompt,
  } = options;

  let points: TrackPoint[] = [];
  let distanceKm = 0;
  let lastKept: TrackPoint | null = null;
  let subscription: Location.LocationSubscription | null = null;
  let session = 0;
  let status: TrackerStatus = 'idle';
  let lastError: PositionTrackerError | null = null;

  function setStatus(next: TrackerStatus): void {
    if (status === next) return;
    status = next;
    onStatusChange?.(next);
  }

  function release(): void {
    session += 1;
    subscription?.remove();
    subscription = null;
  }

  function fail(error: PositionTrackerError): void {
    lastError = error;
    setStatus('error');
    onError?.(error);
  }

  function handlePosition(location: Location.LocationObject): void {
    lastError = null;
    setStatus('tracking');
    const point: TrackPoint = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      timestamp: location.timestamp,
      ...(typeof location.coords.accuracy === 'number' ? { accuracy: location.coords.accuracy } : {}),
      speed: finiteOrNull(location.coords.speed),
      heading: finiteOrNull(location.coords.heading),
    };
    if (lastKept) {
      const step = haversineKm(lastKept, point);
      if (step < minDistanceKm) return;
      distanceKm += step;
    }
    lastKept = point;
    onPoint?.(point);
    points.push(point);
    if (points.length > maxPoints) points = points.slice(points.length - maxPoints);
    onUpdate?.(points);
  }

  async function begin(current: number): Promise<void> {
    try {
      const expoLocation = locationModule();
      const granted = await requestLocationPermission(expoLocation, prompt);
      if (current !== session) return;
      if (!granted) {
        release();
        fail({ code: POSITION_PERMISSION_DENIED, message: 'Location permission denied.' });
        return;
      }
      const watch = await expoLocation.watchPositionAsync(
        positionOptions ?? { accuracy: expoLocation.Accuracy.High },
        (location) => {
          if (current === session) handlePosition(location);
        },
        (reason) => {
          if (current === session) fail({ code: POSITION_UNAVAILABLE, message: reason });
        }
      );
      if (current !== session) {
        watch.remove();
        return;
      }
      subscription = watch;
    } catch (error) {
      if (current !== session) return;
      release();
      fail({
        code: POSITION_UNAVAILABLE,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  function start(): void {
    if (status === 'tracking') return;
    release();
    lastError = null;
    setStatus('tracking');
    void begin(session);
  }

  function stop(): void {
    release();
    lastError = null;
    setStatus('idle');
  }

  function clear(): void {
    stop();
    points = [];
    distanceKm = 0;
    lastKept = null;
    onUpdate?.(points);
  }

  return {
    start,
    stop,
    clear,
    get points() {
      return points;
    },
    get distanceKm() {
      return distanceKm;
    },
    get status() {
      return status;
    },
    get lastError() {
      return lastError;
    },
  };
}
