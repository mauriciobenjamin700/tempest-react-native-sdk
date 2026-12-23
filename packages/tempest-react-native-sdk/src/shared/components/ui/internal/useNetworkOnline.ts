import type { NetworkState } from 'expo-network';

import { loadExpoNetwork } from '../../../../services/utils/expoNetworkPeer';

const UI_MISSING_NETWORK_WARNING =
  '[ui] OfflineIndicator needs the optional peer expo-network (`npx expo install ' +
  'expo-network`); without it the device counts as always online and the indicator never shows.';

/**
 * Stand-in for `useNetworkState` when `expo-network` is not installed: an
 * empty state, which reads as online.
 *
 * @returns An empty network state.
 */
function useUnknownNetworkState(): Partial<NetworkState> {
  return {};
}

/**
 * Whether the device is online, read from `expo-network`'s `useNetworkState`
 * on Android, iOS and web.
 *
 * Online unless the platform says otherwise: `isConnected === false` or
 * `isInternetReachable === false`. Fields that are still `undefined` (the
 * first render, before the native answer) count as online, so an offline
 * banner never flashes at startup.
 *
 * `expo-network` is an optional peer loaded on first render. Without it the
 * device always counts as online and a development build warns once. The
 * peer is either installed or not for the whole process, so the hook picked
 * here is the same on every render.
 *
 * @returns `true` while online.
 */
export function useNetworkOnline(): boolean {
  const useNetworkState = loadExpoNetwork(UI_MISSING_NETWORK_WARNING)?.useNetworkState ?? useUnknownNetworkState;
  const state = useNetworkState();
  return state.isConnected !== false && state.isInternetReachable !== false;
}
