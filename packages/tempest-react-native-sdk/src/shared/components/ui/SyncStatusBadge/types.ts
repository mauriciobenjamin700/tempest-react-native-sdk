import type { SyncTone } from '../../../../services/offline/syncTone';

export { syncToneFromState } from '../../../../services/offline/syncTone';

/**
 * Dominant tone of a `SyncStatusBadge`: an alias of `SyncTone` (`/offline`),
 * kept under the badge's name for source compatibility.
 */
export type SyncStatusBadgeTone = SyncTone;

/**
 * Snapshot a sync engine exposes: the slice of the web SDK `SyncState` the
 * badge reads. `phase` values other than `syncing`/`offline`/`error` read as idle.
 */
export type SyncStatusBadgeState = {
  phase: string;
  pending: number;
};

/**
 * What the badge observes: any engine exposing a snapshot and a change
 * subscription. A structural superset of `SyncStatusSource` (`/offline`, the
 * web `Pick<OfflineSync, 'getState' | 'subscribe'>`): an engine from
 * `createOfflineSync` fits, and so does an app store whose `phase` is any
 * string. Kept wider on purpose, so narrowing it to `SyncStatusSource` would
 * break those stores.
 */
export type SyncStatusBadgeSource = {
  getState: () => SyncStatusBadgeState;
  subscribe: (listener: () => void) => () => void;
};

/** Default labels, ported from tempest-react-sdk's `SYNC_STATUS_MESSAGES` (pt-BR). */
export const SYNC_STATUS_LABELS: Readonly<Record<SyncStatusBadgeTone, string>> = {
  idle: 'Sincronizado',
  syncing: 'Sincronizando…',
  pending: 'Pendente',
  offline: 'Offline',
  error: 'Erro',
};
