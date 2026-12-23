/**
 * Lazy access to `expo-location`, an optional peer dependency.
 *
 * Same pattern as `/webrtc`'s runtime: the module is never imported
 * statically, so an app that only uses the pure helpers of `/geo`
 * (`haversineKm`, `boundingBox`, the road matcher) bundles and runs without
 * `expo-location`. The `require` sits directly inside a `try` block on
 * purpose: Metro (with `transformer.allowOptionalDependencies`, on by default
 * in Expo) then treats it as an optional dependency, so a project without the
 * package still bundles and the require throws only when it runs. Nesting it
 * one block deeper makes it a hard dependency again.
 */

import type * as ExpoLocation from 'expo-location';

/** The `expo-location` module namespace. */
export type LocationModule = typeof ExpoLocation;

/** npm name of the module this file loads. */
export const LOCATION_PACKAGE = 'expo-location';

/**
 * `expo-location` could not be loaded.
 *
 * Not thrown to apps: `useGeolocation` and `createPositionTracker` report it
 * as `POSITION_UNAVAILABLE` with this message, which names the fix.
 */
export class LocationUnavailableError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'LocationUnavailableError';
  }
}

let location: LocationModule | undefined;

/**
 * Load the module, without caching a failure.
 *
 * @returns The module namespace.
 * @throws {LocationUnavailableError} When the package is missing.
 */
function requireLocation(): LocationModule {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-location') as LocationModule;
  } catch (error) {
    throw new LocationUnavailableError(
      `Reading the device position needs the optional peer dependency ${LOCATION_PACKAGE}. ` +
        `Install it with \`npx expo install ${LOCATION_PACKAGE}\` and add its config plugin ` +
        'to app.json for the permission strings. ' +
        `Original error: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}

/**
 * `expo-location`, loaded on first use and cached after.
 *
 * @returns The module namespace.
 * @throws {LocationUnavailableError} When the package is missing.
 */
export function locationModule(): LocationModule {
  location ??= requireLocation();
  return location;
}
