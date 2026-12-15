import { useNetworkState } from 'expo-network';

/**
 * Whether the device is online, read from `expo-network`'s `useNetworkState`
 * on Android, iOS and web.
 *
 * Online unless the platform says otherwise: `isConnected === false` or
 * `isInternetReachable === false`. Fields that are still `undefined` (the
 * first render, before the native answer) count as online, so an offline
 * banner never flashes at startup.
 *
 * @returns `true` while online.
 */
export function useNetworkOnline(): boolean {
  const state = useNetworkState();
  return state.isConnected !== false && state.isInternetReachable !== false;
}
