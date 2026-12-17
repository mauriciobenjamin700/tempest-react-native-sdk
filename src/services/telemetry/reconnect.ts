import type * as ExpoNetwork from 'expo-network';

type NetworkModule = typeof ExpoNetwork;

function loadNetwork(): NetworkModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-network') as NetworkModule;
    return typeof mod?.addNetworkStateListener === 'function' ? mod : null;
  } catch {
    return null;
  }
}

/**
 * Call `onReconnect` every time the device goes from offline to online.
 *
 * Native counterpart of the browser `online` event, built on
 * `expo-network`'s `addNetworkStateListener` (Android, iOS and web). The
 * module is required lazily so a host without it (a Jest run, an older build)
 * simply never fires instead of crashing the reporter.
 *
 * @param onReconnect Called on each offline → online transition.
 * @returns A function that removes the listener.
 */
export function subscribeToReconnect(onReconnect: () => void): () => void {
  const network = loadNetwork();
  if (!network) return () => undefined;
  let online: boolean | null = null;
  try {
    const subscription = network.addNetworkStateListener((state) => {
      const next = state.isInternetReachable ?? state.isConnected ?? null;
      if (next === true && online === false) onReconnect();
      if (next !== null) online = next;
    });
    return () => subscription.remove();
  } catch {
    return () => undefined;
  }
}
