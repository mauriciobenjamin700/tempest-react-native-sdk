/**
 * Offline module: outbox sync engine, conflict policies, network watcher.
 *
 * Not ported yet from the web SDK's `offline` module:
 * - `createOfflineStore` / `ALL_OWNERS` and `createOfflineDatabase`: typed
 *   IndexedDB (Dexie) tables with per-principal ownership. No IndexedDB on
 *   Android/iOS, and no installed native database module (e.g. expo-sqlite)
 *   to back them; the outbox here persists as JSON in AsyncStorage.
 *
 * @packageDocumentation
 */
export { createOfflineSync } from './create-offline-sync';
export type {
  OfflineSync,
  OfflineSyncConfig,
  OutboxCoalesce,
  OutboxEntry,
  OutboxOp,
  PullPage,
  SyncPhase,
  SyncRunSummary,
  SyncState,
  SyncTrigger,
  WatermarkStore,
} from './types';
export { higherVersionWins, lastWriteWins } from './conflict';
export { isQuotaExceededError, StorageFullError } from './storage-full-error';
export { isNetworkStateOnline, watchNetwork, type NetworkWatcher } from './network';
