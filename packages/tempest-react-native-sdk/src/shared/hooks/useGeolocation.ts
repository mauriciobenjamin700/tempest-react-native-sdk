import { useEffect, useState } from 'react';
import * as Location from 'expo-location';

/** Position fields, mirroring the web `GeolocationCoordinates`. */
export interface GeolocationCoords {
  latitude: number;
  longitude: number;
  /** Metres. `null` when the OS does not report it (the web always does). */
  accuracy: number | null;
  altitude: number | null;
  altitudeAccuracy: number | null;
  heading: number | null;
  speed: number | null;
}

/** Error with the web `GeolocationPositionError` codes. */
export interface GeolocationError {
  /** `1` permission denied, `2` position unavailable, `3` timeout. */
  code: 1 | 2 | 3;
  message: string;
}

/** State returned by {@link useGeolocation}. Same shape as the web SDK's. */
export interface GeolocationState {
  loading: boolean;
  error: GeolocationError | null;
  coords: GeolocationCoords | null;
  timestamp: number | null;
}

/** Options for {@link useGeolocation}: the web `PositionOptions` plus switches. */
export interface UseGeolocationOptions {
  /** Requests `Accuracy.High` instead of `Accuracy.Balanced`. */
  enableHighAccuracy?: boolean;
  /** Accept a cached position up to this old (ms) for the one-shot read. */
  maximumAge?: number;
  /** Give up the one-shot read after this many ms (error code `3`). */
  timeout?: number;
  /** Watch the position instead of reading it once. `false` by default. */
  watch?: boolean;
  /** Disables the hook without unmounting. `false` by default. */
  disabled?: boolean;
}

function toState(location: Location.LocationObject): GeolocationState {
  const { latitude, longitude, accuracy, altitude, altitudeAccuracy, heading, speed } =
    location.coords;
  return {
    loading: false,
    error: null,
    coords: { latitude, longitude, accuracy, altitude, altitudeAccuracy, heading, speed },
    timestamp: location.timestamp,
  };
}

function toError(error: unknown, code: 1 | 2 | 3 = 2): GeolocationError {
  return { code, message: error instanceof Error ? error.message : String(error) };
}

function withTimeout<T>(promise: Promise<T>, timeout: number | undefined): Promise<T> {
  if (timeout === undefined || !Number.isFinite(timeout)) return promise;
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new GeolocationTimeout()), timeout);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

class GeolocationTimeout extends Error {
  constructor() {
    super('Timed out while reading the position.');
    this.name = 'GeolocationTimeout';
  }
}

/**
 * Reads (or watches) the device position.
 *
 * Native port of the web SDK's `useGeolocation`, built on `expo-location`.
 * The same `GeolocationState` and options, with these platform notes:
 *
 * - The browser prompts implicitly; here the hook calls
 *   `requestForegroundPermissionsAsync` first, and a refusal is reported as
 *   error code `1`.
 * - `enableHighAccuracy` maps to `Accuracy.High` (else `Balanced`);
 *   `maximumAge` tries `getLastKnownPositionAsync({ maxAge })` before a fresh
 *   read; `timeout` bounds the one-shot read (code `3`).
 * - Watching uses `watchPositionAsync`, which only delivers updates while the
 *   app is in the foreground.
 * - `coords.accuracy` may be `null` (native APIs can omit it).
 *
 * @param options Position options plus `watch` and `disabled`.
 * @returns The latest position, error and loading state.
 */
export function useGeolocation(options: UseGeolocationOptions = {}): GeolocationState {
  const { watch = false, disabled = false, enableHighAccuracy, maximumAge, timeout } = options;
  const [state, setState] = useState<GeolocationState>({
    loading: !disabled,
    error: null,
    coords: null,
    timestamp: null,
  });

  useEffect(() => {
    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;
    const accuracy = enableHighAccuracy ? Location.Accuracy.High : Location.Accuracy.Balanced;
    const fail = (error: GeolocationError) => {
      if (!cancelled) setState((prev) => ({ ...prev, loading: false, error }));
    };
    const succeed = (location: Location.LocationObject) => {
      if (!cancelled) setState(toState(location));
    };

    const start = async () => {
      if (disabled) {
        if (!cancelled) setState((prev) => ({ ...prev, loading: false }));
        return;
      }
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!permission?.granted) {
          fail({ code: 1, message: 'Location permission denied.' });
          return;
        }
        if (watch) {
          const watcher = await Location.watchPositionAsync({ accuracy }, succeed, (message) =>
            fail({ code: 2, message })
          );
          if (cancelled) watcher?.remove();
          else subscription = watcher;
          return;
        }
        const cached =
          maximumAge !== undefined && maximumAge > 0
            ? await Location.getLastKnownPositionAsync({ maxAge: maximumAge })
            : null;
        succeed(
          cached ?? (await withTimeout(Location.getCurrentPositionAsync({ accuracy }), timeout))
        );
      } catch (error) {
        fail(toError(error, error instanceof GeolocationTimeout ? 3 : 2));
      }
    };

    void start();
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [disabled, watch, enableHighAccuracy, maximumAge, timeout]);

  return state;
}
