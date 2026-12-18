/**
 * Lazy access to `react-native-webrtc`, an optional peer dependency.
 *
 * The module is never imported statically. A static import would make every
 * app that touches `tempest-react-native-sdk/webrtc` install the native
 * binding, including apps that only use the pure helpers (`tuneOpus`,
 * `setSenderBitrate`, `createLinkStatsSampler`, `scaleForRoom`), and would
 * crash Expo Go at import time, because the package reads its native module
 * as soon as it is evaluated.
 *
 * The `require` sits directly inside a `try` block on purpose: Metro (with
 * `transformer.allowOptionalDependencies`, `true` in both Metro's and Expo's
 * defaults) treats such a require as an optional dependency, so a project
 * without the package still bundles and the require throws only when it runs.
 * Keep it that way: nesting the require one block deeper (an `if` inside the
 * `try`) makes it a hard dependency again and breaks the bundle of every app
 * that did not install the binding.
 */

import type { WebRtcRuntime } from './runtimeTypes';

/** npm name of the binding this module loads. */
export const WEBRTC_PACKAGE = 'react-native-webrtc';

/** npm name of the Expo config plugin the binding needs. */
export const WEBRTC_CONFIG_PLUGIN = '@config-plugins/react-native-webrtc';

/**
 * `react-native-webrtc` could not be loaded.
 *
 * Either the package is not installed, or it is installed but its native
 * module is not in the binary — the case in Expo Go, which only ships the
 * native modules bundled with it. The message names every fix; the original
 * failure is kept as `cause`.
 */
export class WebRtcUnavailableError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'WebRtcUnavailableError';
  }
}

let runtime: WebRtcRuntime | undefined;

/**
 * Load the binding, without caching a failure.
 *
 * @returns The module namespace.
 * @throws {WebRtcUnavailableError} When the package or its native module is missing.
 */
function requireRuntime(): WebRtcRuntime {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-webrtc') as WebRtcRuntime | null | undefined;
    return assertRuntime(mod);
  } catch (error) {
    if (error instanceof WebRtcUnavailableError) throw error;
    throw new WebRtcUnavailableError(
      `Media capture and peer connections need the optional peer dependency ${WEBRTC_PACKAGE}. ` +
        `Install it with \`npx expo install ${WEBRTC_PACKAGE} ${WEBRTC_CONFIG_PLUGIN}\`, add ` +
        `"${WEBRTC_CONFIG_PLUGIN}" to the "plugins" of app.json, and run a development build ` +
        '(`npx expo run:android|ios` or `eas build --profile development`): Expo Go does not ' +
        'include its native module. ' +
        `Original error: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}

/**
 * Check that a loaded module looks like the binding.
 *
 * @param mod What the require returned.
 * @returns The module, typed.
 * @throws {WebRtcUnavailableError} When it lacks `RTCPeerConnection` or `mediaDevices`.
 */
function assertRuntime(mod: WebRtcRuntime | null | undefined): WebRtcRuntime {
  if (
    mod === null ||
    mod === undefined ||
    typeof mod.RTCPeerConnection !== 'function' ||
    typeof mod.mediaDevices?.getUserMedia !== 'function'
  ) {
    throw new WebRtcUnavailableError(
      `${WEBRTC_PACKAGE} loaded but does not expose RTCPeerConnection and mediaDevices; ` +
        'check that the installed version matches the SDK peer range.',
    );
  }
  return mod;
}

/**
 * The binding, loaded on first use and cached after.
 *
 * A failed load is not cached, so installing the package, rebuilding and
 * reloading the JS bundle is enough to recover.
 *
 * @returns The `react-native-webrtc` namespace.
 * @throws {WebRtcUnavailableError} When the package or its native module is missing.
 */
export function webRtcRuntime(): WebRtcRuntime {
  runtime ??= requireRuntime();
  return runtime;
}

/**
 * Whether `react-native-webrtc` can be loaded in this binary.
 *
 * Lets a screen hide a call button in Expo Go instead of showing an error.
 *
 * @returns `true` when capture and peer connections would work.
 */
export function isWebRtcAvailable(): boolean {
  try {
    webRtcRuntime();
    return true;
  } catch {
    return false;
  }
}
