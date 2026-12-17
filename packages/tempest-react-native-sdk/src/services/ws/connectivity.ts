import * as Network from 'expo-network';
import { Platform } from 'react-native';

/** Live view of whether the device has a network, for the reconnect schedule. */
export interface ConnectivityWatch {
  /** `true` only when the platform positively reported no connection. */
  isOffline: () => boolean;
  /** Stop listening. */
  dispose: () => void;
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
 * @param onOnline - Called on every offline-to-online transition.
 * @returns The watch handle.
 */
export function watchConnectivity(onOnline: () => void): ConnectivityWatch {
  if (Platform.OS === 'web') return watchBrowser(onOnline);
  let offline = false;
  let disposed = false;
  const apply = (state: Network.NetworkState): void => {
    if (disposed) return;
    const next = state.isConnected === false;
    const recovered = offline && !next;
    offline = next;
    if (recovered) onOnline();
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
 * @returns The watch handle.
 */
function watchBrowser(onOnline: () => void): ConnectivityWatch {
  const target = typeof window !== 'undefined' ? window : undefined;
  target?.addEventListener?.('online', onOnline);
  return {
    isOffline: () => typeof navigator !== 'undefined' && navigator.onLine === false,
    dispose: () => target?.removeEventListener?.('online', onOnline),
  };
}
