/** Dominant tone of a {@link SyncStatusBadge}. Same values as the web SDK `SyncTone`. */
export type SyncStatusBadgeTone = 'idle' | 'syncing' | 'pending' | 'offline' | 'error';

/**
 * Snapshot a sync engine exposes: the slice of the web SDK `SyncState` the
 * badge reads. `phase` values other than `syncing`/`offline`/`error` read as idle.
 */
export type SyncStatusBadgeState = {
  phase: string;
  pending: number;
};

/**
 * Structural stand-in for the web SDK `SyncStatusSource`
 * (`Pick<OfflineSync, 'getState' | 'subscribe'>`): any engine exposing a
 * snapshot and a change subscription, so the badge works with the future
 * native offline engine or an app's own store.
 */
export type SyncStatusBadgeSource = {
  getState: () => SyncStatusBadgeState;
  subscribe: (listener: () => void) => () => void;
};

/**
 * Derives the tone from a snapshot. Precedence, ported from tempest-react-sdk's
 * `toneFromState`: syncing → offline → error → pending → idle.
 */
export function syncToneFromState(state: SyncStatusBadgeState): SyncStatusBadgeTone {
  if (state.phase === 'syncing') return 'syncing';
  if (state.phase === 'offline') return 'offline';
  if (state.phase === 'error') return 'error';
  if (state.pending > 0) return 'pending';
  return 'idle';
}

/** Default labels, ported from tempest-react-sdk's `SYNC_STATUS_MESSAGES` (pt-BR). */
export const SYNC_STATUS_LABELS: Readonly<Record<SyncStatusBadgeTone, string>> = {
  idle: 'Sincronizado',
  syncing: 'Sincronizando…',
  pending: 'Pendente',
  offline: 'Offline',
  error: 'Erro',
};
