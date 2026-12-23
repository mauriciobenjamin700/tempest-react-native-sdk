import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import type * as Network from 'expo-network';

import { loadExpoNetwork } from '../../services/utils/expoNetworkPeer';
import { useLatestRef } from './useLatestRef';

const HOOK_MISSING_NETWORK_WARNING =
  '[hooks] useOnline needs the optional peer expo-network (`npx expo install expo-network`); ' +
  'without it the device counts as connected and only pingUrl probes can report offline.';

/** Options for {@link useOnline}. Same shape as the web SDK's. */
export interface UseOnlineOptions {
  /**
   * URL to probe for real connectivity with a periodic `HEAD`. When set, the
   * result is `connected && lastProbeSucceeded`.
   */
  pingUrl?: string;
  /** How often to probe, in ms. `30000` by default. */
  intervalMs?: number;
  /** Abort a probe after this many ms and treat it as offline. `5000` by default. */
  timeoutMs?: number;
}

function isOnline(state: Network.NetworkState | null | undefined): boolean {
  if (!state) return true;
  return state.isConnected !== false && state.isInternetReachable !== false;
}

/**
 * Tracks connectivity and re-renders on changes.
 *
 * Native port of the web SDK's `useOnline`, built on `expo-network`
 * (`getNetworkStateAsync` + `addNetworkStateListener`) instead of
 * `navigator.onLine`. Offline means `isConnected === false` or, where the OS
 * validates it (Android), `isInternetReachable === false`; unknown values
 * count as online, as the web SDK assumes online before the first event.
 *
 * With `pingUrl` it also probes real reachability with a `HEAD` request on an
 * interval, and again on every network change and every return of the app to
 * the foreground (the native counterpart of `visibilitychange`). A probe
 * triggered by a network change reads connectivity from that event's state,
 * not from the last render, so coming back online is probed right away.
 * Probes are sequenced: starting one aborts the previous, and only the most
 * recent probe may set the result, so a slow stale probe (e.g. one hanging
 * until its timeout across a network flap) never overwrites a newer success.
 *
 * `expo-network` is an optional peer loaded on mount. Without it the device
 * counts as connected (a `pingUrl` probe still runs on its interval and on
 * foreground) and a development build warns once.
 *
 * @param options Optional reachability-probe configuration.
 * @returns `true` when the device is online (and reachable, when probing).
 */
export function useOnline(options: UseOnlineOptions = {}): boolean {
  const { pingUrl, intervalMs = 30_000, timeoutMs = 5_000 } = options;
  const [connected, setConnected] = useState(true);
  const [reachable, setReachable] = useState(true);
  const connectedRef = useLatestRef(connected);
  const optionsRef = useLatestRef({ pingUrl, timeoutMs });

  useEffect(() => {
    const Network = loadExpoNetwork(HOOK_MISSING_NETWORK_WARNING);
    if (Network === null) return;
    let cancelled = false;
    const update = (state: Network.NetworkState | null | undefined) => {
      if (!cancelled) setConnected(isOnline(state));
    };
    Promise.resolve(Network.getNetworkStateAsync())
      .then(update)
      .catch(() => undefined);
    const subscription = Network.addNetworkStateListener(update);
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, []);

  useEffect(() => {
    if (!pingUrl) return;
    let cancelled = false;
    let latest = 0;
    let previous: AbortController | null = null;

    const probe = async (state?: Network.NetworkState) => {
      latest += 1;
      const seq = latest;
      previous?.abort();
      previous = null;
      const settle = (value: boolean): void => {
        if (!cancelled && seq === latest) setReachable(value);
      };
      const online = state ? isOnline(state) : connectedRef.current;
      if (!online) {
        settle(false);
        return;
      }
      const controller = new AbortController();
      previous = controller;
      const timer = setTimeout(() => controller.abort(), optionsRef.current.timeoutMs);
      try {
        await fetch(optionsRef.current.pingUrl!, {
          method: 'HEAD',
          cache: 'no-store',
          signal: controller.signal,
        });
        settle(true);
      } catch {
        settle(false);
      } finally {
        clearTimeout(timer);
      }
    };

    void probe();
    const id = setInterval(() => void probe(), intervalMs);
    const network = loadExpoNetwork()?.addNetworkStateListener((state) => void probe(state));
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void probe();
    });
    return () => {
      cancelled = true;
      previous?.abort();
      clearInterval(id);
      network?.remove();
      appState.remove();
    };
  }, [pingUrl, intervalMs, connectedRef, optionsRef]);

  return pingUrl ? connected && reachable : connected;
}
