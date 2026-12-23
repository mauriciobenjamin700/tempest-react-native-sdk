import type * as ExpoNetwork from 'expo-network';

import { isDevBuild } from './devMode';

const warnedMissingNetwork = new Set<string>();

/**
 * Load `expo-network`, an optional peer, on first use.
 *
 * Never imported statically, so every subpath that reads connectivity
 * (`/ws`, `/query`, `/offline`, `useOnline`, `OfflineIndicator`) bundles and
 * runs without it. The `require` sits directly inside a `try` so Metro treats
 * it as an optional dependency (see `/webrtc`'s runtime). When the peer is
 * missing, `missingPeerWarning` is printed once per distinct message in a
 * development build, so each consumer explains its own fallback.
 *
 * @param missingPeerWarning - Warning printed once when the peer is absent.
 * @returns The module, or `null` when it is not installed.
 */
export function loadExpoNetwork(missingPeerWarning?: string): typeof ExpoNetwork | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-network') as typeof ExpoNetwork;
  } catch {
    if (missingPeerWarning && isDevBuild() && !warnedMissingNetwork.has(missingPeerWarning)) {
      warnedMissingNetwork.add(missingPeerWarning);
      console.warn(missingPeerWarning);
    }
    return null;
  }
}
