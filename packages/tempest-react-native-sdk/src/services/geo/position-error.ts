/**
 * The `code` of a position error, shared by `useGeolocation` and
 * `createPositionTracker`, with the values of the browser's
 * `GeolocationPositionError` so code written against the web SDK keeps
 * branching on `code === 1`.
 */
export type GeolocationErrorCode = 1 | 2 | 3;

/** The location permission was refused. Terminal for the tracker. */
export const POSITION_PERMISSION_DENIED = 1;

/**
 * The device could not produce a reading: no signal, location services off, or
 * `expo-location` missing from the app.
 */
export const POSITION_UNAVAILABLE = 2;

/**
 * The one-shot read of `useGeolocation` exceeded its `timeout`. The tracker
 * never reports it: a watch has no deadline.
 */
export const POSITION_TIMEOUT = 3;
