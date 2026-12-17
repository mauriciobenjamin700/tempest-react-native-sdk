import * as Network from 'expo-network';

/**
 * Whether an `expo-network` state means "worth trying the server": connected,
 * and not known to lack internet (`isInternetReachable` is `undefined` while
 * the platform has not checked yet).
 *
 * @param state - The network state.
 * @returns `true` when online.
 */
export function isNetworkStateOnline(state: Network.NetworkState): boolean {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

/** Live connectivity read by the offline engine. */
export interface NetworkWatcher {
  /** Last known connectivity; `true` until the first reading arrives. */
  isOnline: () => boolean;
  /** Stop listening. */
  dispose: () => void;
}

/**
 * Track connectivity with `expo-network` (Android, iOS and web) and call
 * `onOnline` on every offline → online transition — the native counterpart of
 * the browser's `online` event.
 *
 * @param onOnline - Called when connectivity comes back.
 * @returns The watcher.
 */
export function watchNetwork(onOnline?: () => void): NetworkWatcher {
  let online = true;
  let disposed = false;
  const update = (state: Network.NetworkState): void => {
    if (disposed) return;
    const next = isNetworkStateOnline(state);
    const cameBack = next && !online;
    online = next;
    if (cameBack) onOnline?.();
  };
  const subscription = Network.addNetworkStateListener(update);
  Network.getNetworkStateAsync()
    .then(update)
    .catch(() => undefined);
  return {
    isOnline: () => online,
    dispose: () => {
      disposed = true;
      subscription.remove();
    },
  };
}
