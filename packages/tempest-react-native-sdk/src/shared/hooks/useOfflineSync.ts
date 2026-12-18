import { useEffect, useRef, useSyncExternalStore } from 'react';

import { watchNetwork } from '../../services/offline/network';
import {
  type OfflineSync,
  type OutboxOp,
  type SyncRunSummary,
  type SyncState,
  type SyncTrigger,
} from '../../services/offline/types';

/** Auto-flush triggers of {@link useOfflineSync}. */
export interface UseOfflineSyncOptions {
  /** Flush once on mount (trigger `"boot"`). Default `false`. */
  flushOnMount?: boolean;
  /**
   * Flush when connectivity comes back (trigger `"online-event"`), detected with
   * `expo-network` instead of the browser `online` event. Default `true`.
   */
  flushOnOnline?: boolean;
  /** Flush on this interval in ms (trigger `"interval"`); `0` disables. Default `0`. */
  intervalMs?: number;
}

/** Reactive engine state plus its actions. */
export interface UseOfflineSyncResult<TPayload> extends SyncState {
  /** `true` while a run is in progress. */
  syncing: boolean;
  enqueue: (op: OutboxOp, recordId: string, payload?: TPayload) => Promise<string>;
  flush: (trigger?: SyncTrigger) => Promise<SyncRunSummary>;
}

/**
 * Subscribe a component to an {@link OfflineSync} engine created by the app,
 * with optional auto-flush on mount, on reconnection and on an interval. Same
 * API as the web SDK.
 *
 * @param sync - The engine from `createOfflineSync`.
 * @param options - Auto-flush triggers.
 * @returns The state merged with `enqueue`/`flush`.
 */
export function useOfflineSync<TPayload>(
  sync: OfflineSync<TPayload>,
  options: UseOfflineSyncOptions = {}
): UseOfflineSyncResult<TPayload> {
  const { flushOnMount = false, flushOnOnline = true, intervalMs = 0 } = options;
  const state = useSyncExternalStore(sync.subscribe, sync.getState, sync.getState);
  const flushRef = useRef(sync.flush);
  useEffect(() => {
    flushRef.current = sync.flush;
  });

  useEffect(() => {
    if (flushOnMount) void flushRef.current('boot');
  }, [flushOnMount]);

  useEffect(() => {
    if (!flushOnOnline) return;
    const watcher = watchNetwork(() => {
      void flushRef.current('online-event');
    });
    return () => watcher.dispose();
  }, [flushOnOnline]);

  useEffect(() => {
    if (intervalMs <= 0) return;
    const id = setInterval(() => {
      void flushRef.current('interval');
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return { ...state, syncing: state.phase === 'syncing', enqueue: sync.enqueue, flush: sync.flush };
}

/** Dominant tone for a sync status indicator. */
export type SyncTone = 'idle' | 'syncing' | 'pending' | 'offline' | 'error';

/** Display-only status snapshot. */
export interface SyncStatus {
  tone: SyncTone;
  pending: number;
  held: number;
  syncing: boolean;
  offline: boolean;
  lastError: string | null;
}

/** The read-only slice of an engine a status display needs. */
export type SyncStatusSource = Pick<OfflineSync<unknown>, 'getState' | 'subscribe'>;

function toneFromState(state: SyncState): SyncTone {
  if (state.phase === 'syncing') return 'syncing';
  if (state.phase === 'offline') return 'offline';
  if (state.phase === 'error') return 'error';
  if (state.pending > 0) return 'pending';
  return 'idle';
}

/**
 * Display-only companion of {@link useOfflineSync}: collapses the engine state
 * into one tone (syncing → offline → error → pending → idle).
 *
 * @param sync - Any engine, whatever its payload type.
 * @returns The compact status.
 */
export function useSyncStatus(sync: SyncStatusSource): SyncStatus {
  const state = useSyncExternalStore(sync.subscribe, sync.getState, sync.getState);
  return {
    tone: toneFromState(state),
    pending: state.pending,
    held: state.held,
    syncing: state.phase === 'syncing',
    offline: state.phase === 'offline',
    lastError: state.lastError,
  };
}
