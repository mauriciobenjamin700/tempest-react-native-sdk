import { createExpoStorage } from '../../storage/expoStorage';

import { watchNetwork } from './network';
import { isQuotaExceededError, StorageFullError } from './storage-full-error';
import type {
  OfflineSync,
  OfflineSyncConfig,
  OutboxEntry,
  OutboxOp,
  SyncRunSummary,
  SyncState,
  SyncTrigger,
  WatermarkStore,
} from './types';

const INITIAL_STATE: SyncState = {
  phase: 'idle',
  pending: 0,
  held: 0,
  lastSummary: null,
  lastError: null,
  lastSyncedAt: null,
  uploadedBytes: 0,
  totalBytes: 0,
  pendingBytes: 0,
  persisted: true,
};

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function randomId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Offline-first sync engine: a durable outbox delivered in FIFO order per
 * record, then a paginated delta pull — the native port of the web SDK's
 * `createOfflineSync`, with the same `enqueue` / `flush` / `getState` /
 * `subscribe` contract and the same run summary.
 *
 * Native divergences (documented on {@link OfflineSyncConfig}): the outbox is
 * persisted as JSON in a `StorageAdapter` (AsyncStorage by default) instead of
 * IndexedDB; connectivity comes from `expo-network`; `pullPage` is optional;
 * principal ownership (`getPrincipal`, `foreignEntries`), cross-tab locking and
 * attachments are not supported — one app process owns the outbox.
 *
 * A failing entry keeps its record's later entries queued (`deferred`) without
 * holding up other records. A run that finds the device offline is skipped.
 *
 * Only an outbox that fails to parse is discarded. When reading the storage
 * fails, the stored outbox is left untouched, the state reports
 * `phase: "error"` with `lastError`, and the next call retries the read;
 * `enqueue` / `pendingCount` / `listPending` reject (and `flush` reports a
 * failed run) until it succeeds, so a new write never overwrites the queue.
 * Concurrent callers share a single retry per failed read, and a read that
 * lands after the outbox is already loaded never replaces it in memory.
 *
 * `state.persisted` comes from the storage adapter's `persistent` flag: `false`
 * when the outbox only lives in memory (e.g. `createExpoStorage()` without the
 * AsyncStorage native module), `true` for a persistent or custom adapter.
 *
 * `clearOutbox` joins the same write chain as every save, so a save queued
 * with an older snapshot cannot resurrect the outbox after it was cleared
 * (e.g. on logout while a flush is persisting attempts).
 *
 * @param config - Delivery, pull and storage configuration.
 * @returns The engine.
 */
export function createOfflineSync<TPayload = unknown, TRemote = unknown>(
  config: OfflineSyncConfig<TPayload, TRemote>
): OfflineSync<TPayload> {
  const storage = config.storage ?? createExpoStorage();
  const outboxKey = `${config.databaseName}:${config.tableName ?? 'outbox'}`;
  const idPrefix = config.idPrefix ?? '';
  const listeners = new Set<(state: SyncState) => void>();
  let entries: OutboxEntry<TPayload>[] = [];
  let state: SyncState = { ...INITIAL_STATE, persisted: storage.persistent ?? true };
  let lastEnqueuedAt = 0;
  let epoch = 0;
  let running: Promise<SyncRunSummary> | null = null;
  let writing: Promise<void> = Promise.resolve();
  const network = config.isOnline ? null : watchNetwork();
  const isOnline = config.isOnline ?? (() => network?.isOnline() ?? true);

  let watermarkValue: string | null = null;
  const configured = config.watermark ?? { storageKey: `${config.databaseName}:watermark` };
  const watermark: WatermarkStore =
    'get' in configured
      ? configured
      : {
          get: () => watermarkValue,
          set: (value) => {
            watermarkValue = value;
            storage.setItem(configured.storageKey, value).catch(() => undefined);
          },
          clear: () => {
            watermarkValue = null;
            storage.removeItem(configured.storageKey).catch(() => undefined);
          },
        };

  function emit(patch: Partial<SyncState>): void {
    state = { ...state, ...patch, pending: entries.length };
    listeners.forEach((listener) => listener(state));
  }

  let loaded = false;

  async function load(): Promise<void> {
    let raw: string | null;
    try {
      raw = await storage.getItem(outboxKey);
    } catch (error) {
      emit({ phase: 'error', lastError: messageOf(error) });
      return;
    }
    if (loaded) return;
    try {
      const stored = raw ? (JSON.parse(raw) as OutboxEntry<TPayload>[]) : [];
      entries = stored.sort((a, b) => a.enqueuedAt - b.enqueuedAt);
    } catch {
      entries = [];
      await storage.removeItem(outboxKey).catch(() => undefined);
    }
    lastEnqueuedAt = Math.max(lastEnqueuedAt, ...entries.map((entry) => entry.enqueuedAt));
    if (!('get' in configured)) {
      watermarkValue = await storage.getItem(configured.storageKey).catch(() => null);
    }
    loaded = true;
    emit({});
  }

  let ready = load();

  async function ensureLoaded(): Promise<void> {
    const failed = ready;
    await failed;
    if (loaded) return;
    if (ready === failed) ready = load();
    await ready;
    if (!loaded) throw new Error(state.lastError ?? 'Outbox storage is unavailable.');
  }

  function save(): Promise<void> {
    const snapshot = JSON.stringify(entries);
    writing = writing.catch(() => undefined).then(() => storage.setItem(outboxKey, snapshot));
    return writing;
  }

  async function enqueue(op: OutboxOp, recordId: string, payload?: TPayload): Promise<string> {
    await ensureLoaded();
    lastEnqueuedAt = Math.max(Date.now(), lastEnqueuedAt + 1);
    const entry: OutboxEntry<TPayload> = {
      id: randomId(idPrefix),
      op,
      recordId,
      enqueuedAt: lastEnqueuedAt,
      attempts: 0,
      ...(op !== 'delete' && payload !== undefined ? { payload } : {}),
    };
    entries = [...entries, entry];
    try {
      await save();
    } catch (error) {
      entries = entries.filter((item) => item.id !== entry.id);
      throw isQuotaExceededError(error) ? new StorageFullError(error) : error;
    }
    emit({});
    return entry.id;
  }

  function foldGroup(snapshot: OutboxEntry<TPayload>[], start: number): OutboxEntry<TPayload>[] {
    const first = snapshot[start];
    if (!config.coalesce || first.op === 'delete') return [first];
    const group = [first];
    for (let index = start + 1; index < snapshot.length; index += 1) {
      const next = snapshot[index];
      if (next.recordId !== first.recordId) continue;
      if (next.op !== 'update') break;
      group.push(next);
    }
    return group;
  }

  function mergePayload(group: OutboxEntry<TPayload>[]): TPayload | undefined {
    const merge = config.coalesce;
    return group.slice(1).reduce<TPayload | undefined>((folded, next) => {
      if (typeof merge === 'function' && folded !== undefined && next.payload !== undefined) {
        return merge(folded, next.payload);
      }
      return next.payload ?? folded;
    }, group[0].payload);
  }

  async function deliverOutbox(summary: SyncRunSummary, startEpoch: number): Promise<void> {
    const snapshot = [...entries];
    const handled = new Set<string>();
    const failedRecords = new Set<string>();
    for (let index = 0; index < snapshot.length; index += 1) {
      if (epoch !== startEpoch) return;
      const entry = snapshot[index];
      if (handled.has(entry.id)) continue;
      if (failedRecords.has(entry.recordId)) {
        summary.deferred += 1;
        continue;
      }
      const group = foldGroup(snapshot, index);
      group.forEach((item) => handled.add(item.id));
      const delivery: OutboxEntry<TPayload> =
        group.length > 1 ? { ...entry, payload: mergePayload(group) } : entry;
      try {
        await config.deliver(delivery);
        const ids = new Set(group.map((item) => item.id));
        entries = entries.filter((item) => !ids.has(item.id));
        summary.succeeded += 1;
        if (group.length > 1) summary.coalesced = (summary.coalesced ?? 0) + group.length - 1;
        await save().catch(() => undefined);
        await config.onEntryDelivered?.(delivery);
      } catch (error) {
        const message = messageOf(error);
        entries = entries.map((item) =>
          item.id === entry.id ? { ...item, attempts: item.attempts + 1, lastError: message } : item
        );
        summary.failed += 1;
        summary.lastError = message;
        failedRecords.add(entry.recordId);
        await save().catch(() => undefined);
        await config.onEntryFailed?.(entry, error);
      }
      emit({});
    }
  }

  async function pull(summary: SyncRunSummary, startEpoch: number): Promise<void> {
    if (!config.pullPage) return;
    let cursor: string | null = null;
    let serverTime: string | null = null;
    try {
      do {
        const page = await config.pullPage(watermark.get(), cursor);
        if (epoch !== startEpoch) return;
        for (const item of page.items) await config.applyRemote?.(item);
        cursor = page.nextCursor;
        serverTime = page.serverTime ?? serverTime;
      } while (cursor !== null && epoch === startEpoch);
      if (serverTime !== null && epoch === startEpoch) watermark.set(serverTime);
    } catch (error) {
      summary.failed += 1;
      summary.lastError = messageOf(error);
    }
  }

  async function run(trigger: SyncTrigger): Promise<SyncRunSummary> {
    const started = Date.now();
    const summary: SyncRunSummary = {
      trigger,
      succeeded: 0,
      failed: 0,
      deferred: 0,
      durationMs: 0,
      skipped: false,
      lastError: null,
    };
    try {
      await ensureLoaded();
    } catch (error) {
      summary.failed = 1;
      summary.lastError = messageOf(error);
      emit({ phase: 'error', lastSummary: summary, lastError: summary.lastError });
      return summary;
    }
    if (!isOnline()) {
      summary.skipped = true;
      emit({ phase: 'offline', lastSummary: summary });
      return summary;
    }
    const startEpoch = epoch;
    emit({ phase: 'syncing' });
    await deliverOutbox(summary, startEpoch);
    if (epoch === startEpoch) await pull(summary, startEpoch);
    if (epoch !== startEpoch) summary.interrupted = true;
    summary.durationMs = Date.now() - started;
    emit({
      phase: summary.failed > 0 ? 'error' : 'idle',
      lastSummary: summary,
      lastError: summary.lastError,
      lastSyncedAt: Date.now(),
    });
    return summary;
  }

  function flush(trigger: SyncTrigger = 'manual'): Promise<SyncRunSummary> {
    if (running) return running;
    running = run(trigger).finally(() => {
      running = null;
    });
    return running;
  }

  return {
    enqueue,
    flush,
    pendingCount: async () => {
      await ensureLoaded();
      return entries.length;
    },
    listPending: async () => {
      await ensureLoaded();
      return [...entries];
    },
    clearOutbox: async () => {
      await ready;
      epoch += 1;
      entries = [];
      writing = writing.catch(() => undefined).then(() => storage.removeItem(outboxKey));
      await writing;
      emit({ phase: 'idle', lastError: null });
    },
    resetWatermark: () => {
      epoch += 1;
      watermark.clear();
    },
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispose: () => {
      network?.dispose();
      listeners.clear();
    },
  };
}
