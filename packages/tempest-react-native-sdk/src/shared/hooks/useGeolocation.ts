import { useEffect, useState } from 'react';

import { useLatestRef } from './useLatestRef';
import type * as Location from 'expo-location';

import { requestLocationPermission } from '../../services/geo/location-permission';
import { locationModule } from '../../services/geo/location-runtime';
import { gateFromSetting } from '../../services/permissions/gate';
import type { PermissionPromptSetting } from '../../services/permissions/promptTypes';
import { useOptionalPermissionAsk } from '../components/PermissionPrompt/useOptionalPermissionAsk';
import {
  type GeolocationErrorCode,
  POSITION_PERMISSION_DENIED,
  POSITION_TIMEOUT,
  POSITION_UNAVAILABLE,
} from '../../services/geo/position-error';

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
  /**
   * {@link POSITION_PERMISSION_DENIED} (`1`), {@link POSITION_UNAVAILABLE}
   * (`2`, also when `expo-location` is not installed) or
   * {@link POSITION_TIMEOUT} (`3`). Same type as `PositionTrackerError.code`.
   */
  code: GeolocationErrorCode;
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
  /** Give up the one-shot read after this many ms ({@link POSITION_TIMEOUT}). */
  timeout?: number;
  /** Watch the position instead of reading it once. `false` by default. */
  watch?: boolean;
  /** Disables the hook without unmounting. `false` by default. */
  disabled?: boolean;
  /**
   * Native addition: show the styled pre-permission prompt before the system
   * dialog (`true` or prompt options; needs a `ModalsProvider`). "Agora não"
   * reports {@link POSITION_PERMISSION_DENIED} without asking the system.
   * Read when the hook starts reading; changing it does not restart the read.
   */
  prompt?: PermissionPromptSetting;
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

function toError(
  error: unknown,
  code: GeolocationErrorCode = POSITION_UNAVAILABLE
): GeolocationError {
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
 *   {@link POSITION_PERMISSION_DENIED}. With `prompt`, the styled
 *   pre-permission prompt shows before the system dialog.
 * - `expo-location` is loaded when the hook first reads, not when `/geo` is
 *   imported; without it the hook reports {@link POSITION_UNAVAILABLE} with a
 *   message naming the install command.
 * - `enableHighAccuracy` maps to `Accuracy.High` (else `Balanced`);
 *   `maximumAge` tries `getLastKnownPositionAsync({ maxAge })` before a fresh
 *   read; `timeout` bounds the one-shot read ({@link POSITION_TIMEOUT}).
 * - Watching uses `watchPositionAsync`, which only delivers updates while the
 *   app is in the foreground.
 * - `coords.accuracy` may be `null` (native APIs can omit it).
 *
 * @param options Position options plus `watch` and `disabled`.
 * @returns The latest position, error and loading state.
 */
export function useGeolocation(options: UseGeolocationOptions = {}): GeolocationState {
  const { watch = false, disabled = false, enableHighAccuracy, maximumAge, timeout, prompt } = options;
  const ask = useOptionalPermissionAsk();
  const promptRef = useLatestRef({ prompt, ask });
  const [state, setState] = useState<GeolocationState>({
    loading: !disabled,
    error: null,
    coords: null,
    timestamp: null,
  });

  useEffect(() => {
    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;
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
        const expoLocation = locationModule();
        const accuracy = enableHighAccuracy
          ? expoLocation.Accuracy.High
          : expoLocation.Accuracy.Balanced;
        const gate = gateFromSetting(promptRef.current.prompt, promptRef.current.ask, 'useGeolocation');
        if (!(await requestLocationPermission(expoLocation, gate))) {
          fail({ code: POSITION_PERMISSION_DENIED, message: 'Location permission denied.' });
          return;
        }
        if (watch) {
          const watcher = await expoLocation.watchPositionAsync({ accuracy }, succeed, (message) =>
            fail({ code: POSITION_UNAVAILABLE, message })
          );
          if (cancelled) watcher?.remove();
          else subscription = watcher;
          return;
        }
        const cached =
          maximumAge !== undefined && maximumAge > 0
            ? await expoLocation.getLastKnownPositionAsync({ maxAge: maximumAge })
            : null;
        succeed(
          cached ??
            (await withTimeout(expoLocation.getCurrentPositionAsync({ accuracy }), timeout))
        );
      } catch (error) {
        fail(
          toError(error, error instanceof GeolocationTimeout ? POSITION_TIMEOUT : POSITION_UNAVAILABLE)
        );
      }
    };

    void start();
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [disabled, watch, enableHighAccuracy, maximumAge, timeout, promptRef]);

  return state;
}
