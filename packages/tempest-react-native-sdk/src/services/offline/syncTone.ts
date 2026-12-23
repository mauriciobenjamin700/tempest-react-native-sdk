/** Dominant tone for a sync status indicator. Same values as the web SDK `SyncTone`. */
export type SyncTone = 'idle' | 'syncing' | 'pending' | 'offline' | 'error';

/**
 * Derive the dominant {@link SyncTone} from an engine snapshot. Precedence,
 * ported from tempest-react-sdk's `toneFromState`: syncing → offline → error
 * → pending → idle, so an in-flight run reads as active even while entries
 * remain queued. Any other `phase` reads as idle (or pending with a queue).
 *
 * The one rule behind `useSyncStatus` and `SyncStatusBadge`.
 *
 * @param state - `phase` and `pending` of a `SyncState`, or of any store shaped like it.
 * @returns The tone to render.
 */
export function syncToneFromState(state: { phase: string; pending: number }): SyncTone {
  if (state.phase === 'syncing') return 'syncing';
  if (state.phase === 'offline') return 'offline';
  if (state.phase === 'error') return 'error';
  if (state.pending > 0) return 'pending';
  return 'idle';
}
