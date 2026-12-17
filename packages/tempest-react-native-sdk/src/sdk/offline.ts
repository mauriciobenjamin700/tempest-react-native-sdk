/**
 * `tempest-react-native-sdk/offline` entry.
 */
export { createOfflineSync } from '../services/offline/create-offline-sync';
export { higherVersionWins, lastWriteWins } from '../services/offline/conflict';
export {
  isNetworkStateOnline,
  watchNetwork,
  type NetworkWatcher,
} from '../services/offline/network';
export { isQuotaExceededError, StorageFullError } from '../services/offline/storage-full-error';
export {
  type OfflineSync,
  type OfflineSyncConfig,
  type OutboxCoalesce,
  type OutboxEntry,
  type OutboxOp,
  type PullPage,
  type SyncPhase,
  type SyncRunSummary,
  type SyncState,
  type SyncTrigger,
  type WatermarkStore,
} from '../services/offline/types';
