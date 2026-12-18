/**
 * Offline module: outbox sync engine, conflict policies, network watcher.
 *
 * Not applicable on native (web SDK `offline` exports left out on purpose):
 * - `createOfflineStore` / `ALL_OWNERS` and `createOfflineDatabase` (with
 *   `OfflineStore`, `OfflineStoreConfig`, `ListOptions`, `OwnerScope`,
 *   `OfflineDatabase*`, `OfflineSchema`, `OfflineTable*Config`): their surface is Dexie itself — Dexie index
 *   strings, schema versions, and the raw `Table`/`Dexie` handles — over
 *   IndexedDB, which Android/iOS do not have. A native store needs a database
 *   module (e.g. expo-sqlite), which is not a dependency; the outbox here
 *   persists as JSON in AsyncStorage instead.
 * - `OutboxAttachment`, `OutboxAttachmentRef`, `OutboxAttachmentUploadOptions`
 *   and `OutboxAttachments`: outbox attachments store `Blob`s in IndexedDB.
 *   The native engine has no attachment store, so the `SyncState` byte
 *   counters (`uploadedBytes`, `totalBytes`, `pendingBytes`) are always `0`.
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
