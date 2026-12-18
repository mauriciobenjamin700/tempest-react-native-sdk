import type { StorageAdapter } from '../../storage/types';

/** The mutation kind of a queued entry. */
export type OutboxOp = 'create' | 'update' | 'delete';

/**
 * A single queued mutation.
 *
 * @typeParam TPayload - Record snapshot carried by `create`/`update` entries.
 */
export interface OutboxEntry<TPayload = unknown> {
  /** Stable per-entry id. */
  id: string;
  /** The mutation kind. */
  op: OutboxOp;
  /** Primary key of the record the mutation targets. */
  recordId: string;
  /** Epoch ms when queued — the FIFO key, strictly increasing per engine. */
  enqueuedAt: number;
  /** Delivery attempts made so far. */
  attempts: number;
  /** Last delivery error message. */
  lastError?: string;
  /** Record snapshot for `create`/`update`. */
  payload?: TPayload;
}

/** Why a sync run was triggered. Any string is accepted for telemetry labels. */
export type SyncTrigger =
  | 'boot'
  | 'online-event'
  | 'after-mutation'
  | 'manual'
  | 'interval'
  | (string & {});

/** One page of the server delta pull. */
export interface PullPage<TRemote> {
  /** Items changed since the watermark, in this page. */
  items: TRemote[];
  /** Cursor for the next page, or `null` on the last page. */
  nextCursor: string | null;
  /** Server clock to persist as the next watermark; `null` keeps it. */
  serverTime: string | null;
}

/** Outcome of one {@link OfflineSync.flush} run. */
export interface SyncRunSummary {
  trigger: SyncTrigger;
  /** Deliveries that reached the server. */
  succeeded: number;
  /** Entries that failed and stay queued. */
  failed: number;
  /** Entries left untried because an earlier entry of the same record failed. */
  deferred: number;
  durationMs: number;
  /** `true` when skipped for being offline. */
  skipped: boolean;
  lastError: string | null;
  /** `true` when `clearOutbox`/`resetWatermark` stopped the run early. */
  interrupted?: true;
  /** Entries folded into another delivery of the same record. Absent when zero. */
  coalesced?: number;
}

/** How queued edits of the same record are folded into one delivery. */
export type OutboxCoalesce<TPayload> = boolean | ((folded: TPayload, next: TPayload) => TPayload);

/** Coarse lifecycle phase of the engine. */
export type SyncPhase = 'idle' | 'syncing' | 'offline' | 'error';

/** Immutable snapshot of the engine state (a new object on every change). */
export interface SyncState {
  phase: SyncPhase;
  /** Queued mutations. */
  pending: number;
  /** Always `0`: per-principal ownership is not supported on native. */
  held: number;
  lastSummary: SyncRunSummary | null;
  lastError: string | null;
  lastSyncedAt: number | null;
  /** Always `0`: attachments are not supported on native. */
  uploadedBytes: number;
  /** Always `0`: attachments are not supported on native. */
  totalBytes: number;
  /** Always `0`: attachments are not supported on native. */
  pendingBytes: number;
  /** `true` when the outbox lives in persistent storage, `false` in memory. */
  persisted: boolean | null;
}

/** Pluggable persistence for the pull watermark. */
export interface WatermarkStore {
  get: () => string | null;
  set: (value: string) => void;
  clear: () => void;
}

/** Configuration of {@link createOfflineSync}. */
export interface OfflineSyncConfig<TPayload, TRemote> {
  /** Namespace of the outbox in storage (the web SDK's IndexedDB name). */
  databaseName: string;
  /** Outbox name inside the namespace. Default `"outbox"`. */
  tableName?: string;
  /** Accepted for parity; storage keys carry no schema version. */
  version?: number;
  /** Prefix of generated entry ids. */
  idPrefix?: string;
  /**
   * Native addition: where the outbox and the `{ storageKey }` watermark live.
   * Default `createExpoStorage()` (AsyncStorage). The web SDK uses IndexedDB.
   */
  storage?: StorageAdapter;
  /** Send one entry to the server; throw to keep it queued. */
  deliver: (entry: OutboxEntry<TPayload>) => Promise<void>;
  /** Fetch one page of server changes since the watermark. Omit for push-only sync. */
  pullPage?: (since: string | null, cursor: string | null) => Promise<PullPage<TRemote>>;
  /** Apply one pulled item locally. */
  applyRemote?: (item: TRemote) => Promise<void>;
  /** Watermark persistence. Default `{ storageKey: "<databaseName>:watermark" }`. */
  watermark?: WatermarkStore | { storageKey: string };
  onEntryDelivered?: (entry: OutboxEntry<TPayload>) => void | Promise<void>;
  onEntryFailed?: (entry: OutboxEntry<TPayload>, error: unknown) => void | Promise<void>;
  /**
   * Connectivity check before a run. Default: the last state reported by
   * `expo-network` (`isConnected && isInternetReachable !== false`).
   */
  isOnline?: () => boolean;
  /** Fold consecutive `update`s of a record (after its `create`) into one delivery. */
  coalesce?: OutboxCoalesce<TPayload>;
}

/** The offline sync engine. */
export interface OfflineSync<TPayload> {
  /** Queue a mutation and return its id. Rejects with `StorageFullError` on a full disk. */
  enqueue: (op: OutboxOp, recordId: string, payload?: TPayload) => Promise<string>;
  /** Deliver the outbox, then pull. Concurrent calls join the running one. */
  flush: (trigger?: SyncTrigger) => Promise<SyncRunSummary>;
  pendingCount: () => Promise<number>;
  listPending: () => Promise<OutboxEntry<TPayload>[]>;
  /** Drop every queued entry (logout). Interrupts a running flush. */
  clearOutbox: () => Promise<void>;
  /** Forget the watermark (account switch). Interrupts a running flush. */
  resetWatermark: () => void;
  getState: () => SyncState;
  subscribe: (listener: (state: SyncState) => void) => () => void;
  /** Stop listening to the network and drop subscribers. */
  dispose: () => void;
}
