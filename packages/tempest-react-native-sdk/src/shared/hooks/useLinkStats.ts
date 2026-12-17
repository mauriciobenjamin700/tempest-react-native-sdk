import { useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import {
  createLinkStatsSampler,
  type LinkStats,
  type LinkStatsKind,
  type LinkStatsSampler,
} from '../../services/webrtc/linkStats';
import { type WebRtcStatsSource } from '../../services/webrtc/types';

/** Options of {@link useLinkStats}. Same as the web SDK. */
export interface UseLinkStatsOptions {
  /** How often to sample, in milliseconds. Default `2000`. */
  intervalMs?: number;
  /**
   * Stop sampling while the app is not in the foreground. Default `true`.
   * Only the measuring stops; the call itself keeps running.
   */
  pauseWhenHidden?: boolean;
  /** Which media the throughput counts. Default `"video"`. */
  kind?: LinkStatsKind;
}

/**
 * Whether the app is in the foreground, from `AppState`.
 *
 * @returns `false` only while `AppState` reports `background` or `inactive`;
 *   `unknown` and a missing state (web, early startup) count as foreground.
 */
function useAppActive(): boolean {
  const [state, setState] = useState<AppStateStatus | null>(
    () => (AppState.currentState as AppStateStatus | null | undefined) ?? null
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', setState);
    return () => subscription.remove();
  }, []);
  return state !== 'background' && state !== 'inactive';
}

/**
 * Poll one connection's throughput, resolution and round trip. Same API as the
 * web SDK.
 *
 * Sampling runs only while the connection is `"connected"`; the last reading
 * is kept across pauses, and coming back from one resets the rate baseline.
 *
 * Platform divergences: "hidden" is read from `AppState` (`background`, and
 * iOS `inactive` too) instead of the Page Visibility API.
 * The connection is typed structurally (`getStats` + `connectionState`): this
 * SDK does not ship `react-native-webrtc`, so on Android/iOS pass the
 * connection of whichever WebRTC module the app installed; on web a browser
 * `RTCPeerConnection` works as is.
 *
 * @param connection - The connection to watch, or `null` before one exists.
 * @param options - See {@link UseLinkStatsOptions}.
 * @returns The latest reading, or `null` before the first sample lands.
 *
 * @example
 * const stats = useLinkStats(pc);
 * <Text>{stats ? `${stats.kbps} kbps · ${stats.rttMs ?? '—'} ms` : 'medindo…'}</Text>
 */
export function useLinkStats(
  connection: WebRtcStatsSource | null,
  options: UseLinkStatsOptions = {}
): LinkStats | null {
  const { intervalMs = 2000, pauseWhenHidden = true, kind } = options;
  const [reading, setReading] = useState<{
    connection: WebRtcStatsSource;
    kind: LinkStatsKind | undefined;
    stats: LinkStats;
  } | null>(null);
  const samplerRef = useRef<LinkStatsSampler | null>(null);
  const inFlightRef = useRef(false);
  const active = useAppActive();
  const hidden = pauseWhenHidden && !active;

  useEffect(() => {
    samplerRef.current = createLinkStatsSampler(kind === undefined ? {} : { kind });
  }, [connection, kind]);

  useEffect(() => {
    if (!hidden) samplerRef.current?.reset();
  }, [hidden]);

  useEffect(() => {
    if (connection === null || hidden) return undefined;
    const timer = setInterval(() => {
      const sampler = samplerRef.current;
      if (sampler === null) return;
      if (connection.connectionState !== 'connected') return;
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      void sampler
        .sample(connection)
        .then((stats) => setReading({ connection, kind, stats }))
        .catch(() => undefined)
        .finally(() => {
          inFlightRef.current = false;
        });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [connection, hidden, intervalMs, kind]);

  return reading !== null && reading.connection === connection && reading.kind === kind
    ? reading.stats
    : null;
}
