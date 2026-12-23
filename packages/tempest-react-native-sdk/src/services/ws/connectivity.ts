import type * as ExpoNetwork from 'expo-network';
import { Platform } from 'react-native';

import { isDevBuild } from '../utils/devMode';

const warnedMissingNetwork = new Set<string>();

const WS_MISSING_NETWORK_WARNING =
  '[ws] waitForOnline needs the optional peer expo-network (`npx expo install ' +
  'expo-network`); without it the socket retries on its backoff schedule as if online. ' +
  'Pass waitForOnline: false to silence this.';

/**
 * Load `expo-network`, an optional peer, on first use.
 *
 * Never imported statically, so `/ws` bundles and runs without it: an app
 * that passes `waitForOnline: false`, or only runs on web, does not need it.
 * The `require` sits directly inside a `try` so Metro treats it as an
 * optional dependency (see `/webrtc`'s runtime).
 *
 * @returns The module, or `null` when it is not installed.
 */
function loadNetwork(): typeof ExpoNetwork | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-network') as typeof ExpoNetwork;
  } catch {
    return null;
  }
}

/** Live view of whether the device has a network, for the reconnect schedule. */
export interface ConnectivityWatch {
  /** `true` only when the platform positively reported no connection. */
  isOffline: () => boolean;
  /** Stop listening. */
  dispose: () => void;
}

/** Options of {@link watchConnectivity}. */
export interface WatchConnectivityOptions {
  /** Called on every online-to-offline transition. */
  onOffline?: () => void;
  /**
   * Warning printed once, in a development build, when `expo-network` is not
   * installed. Defaults to the `/ws` one.
   */
  missingPeerWarning?: string;
}

/**
 * Watch connectivity and call `onOnline` when the device comes back.
 *
 * The web SDK reads `navigator.onLine` and the `online` event, which React
 * Native does not implement (`navigator.onLine` is `undefined` there). On
 * Android and iOS this reads `expo-network` instead: the state is seeded
 * asynchronously by `getNetworkStateAsync` and kept by
 * `addNetworkStateListener`, so until the first answer arrives the device is
 * assumed online, which only costs a retry. Only `isConnected === false` counts
 * as offline: `isInternetReachable` starts `false` on Android before the probe
 * finishes. On web the browser APIs are used, because expo-network reports
 * `type: UNKNOWN` (and so `isConnected: false`) for a connected browser.
 *
 * Without `expo-network` installed the device is treated as always online:
 * reconnects follow the backoff schedule alone, as with
 * `waitForOnline: false`, and a development build warns once.
 *
 * @param onOnline - Called on every offline-to-online transition.
 * @param options - An offline callback and the missing-peer warning.
 * @returns The watch handle.
 */
export function watchConnectivity(
  onOnline: () => void,
  options: WatchConnectivityOptions = {},
): ConnectivityWatch {
  const { onOffline, missingPeerWarning = WS_MISSING_NETWORK_WARNING } = options;
  if (Platform.OS === 'web') return watchBrowser(onOnline, onOffline);
  const Network = loadNetwork();
  if (Network === null) {
    if (isDevBuild() && !warnedMissingNetwork.has(missingPeerWarning)) {
      warnedMissingNetwork.add(missingPeerWarning);
      console.warn(missingPeerWarning);
    }
    return { isOffline: () => false, dispose: () => undefined };
  }
  let offline = false;
  let disposed = false;
  const apply = (state: ExpoNetwork.NetworkState): void => {
    if (disposed) return;
    const next = state.isConnected === false;
    const recovered = offline && !next;
    const lost = !offline && next;
    offline = next;
    if (recovered) onOnline();
    if (lost) onOffline?.();
  };
  const subscription = Network.addNetworkStateListener(apply);
  Network.getNetworkStateAsync().then(apply, () => undefined);
  return {
    isOffline: () => offline,
    dispose: () => {
      disposed = true;
      subscription.remove();
    },
  };
}

/**
 * Browser flavour of {@link watchConnectivity}, used by react-native-web.
 *
 * @param onOnline - Called on the `online` event.
 * @param onOffline - Called on the `offline` event.
 * @returns The watch handle.
 */
function watchBrowser(onOnline: () => void, onOffline?: () => void): ConnectivityWatch {
  const target = typeof window !== 'undefined' ? window : undefined;
  const offline = (): void => onOffline?.();
  target?.addEventListener?.('online', onOnline);
  target?.addEventListener?.('offline', offline);
  return {
    isOffline: () => typeof navigator !== 'undefined' && navigator.onLine === false,
    dispose: () => {
      target?.removeEventListener?.('online', onOnline);
      target?.removeEventListener?.('offline', offline);
    },
  };
}
