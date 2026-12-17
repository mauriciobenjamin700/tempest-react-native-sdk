import type { StorageAdapter } from '../../storage/types';

import type { AppErrorReportSchema } from './appErrorSchema';

/**
 * The `localStorage` subset the queue needs, so a test or a non-browser host
 * can hand in its own.
 */
export interface AppErrorQueueStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

/** One queued report and how many identical ones were folded into it. */
export interface AppErrorQueueEntry {
  report: AppErrorReportSchema;
  /** How many times this exact report was raised while it waited. */
  count: number;
  /**
   * The token in force when the report was raised, as a one-way fingerprint
   * (`"t:<hex>"`) — never the token itself. `null` means there was none;
   * the field is missing on entries persisted before it existed (≤ 0.76.0).
   *
   * The bearer is resolved when the queue drains, not when the error happens,
   * so this is what keeps a report user A raised offline from leaving with
   * user B's token: the bearer only goes out when it is the very token whose
   * fingerprint is stored here.
   */
  session?: string | null;
  /**
   * Who `getPrincipal` said was signed in when the report was raised, as a
   * one-way fingerprint (`"p:<hex>"`). Only set when the reporter has a
   * `getPrincipal`; `null` means it named nobody. It never grants the bearer
   * — `session` does — it only decides whether `foreignReports: "drop"`
   * discards the entry.
   */
  owner?: string | null;
}

/** Who a report is stamped with when it is raised. */
export interface AppErrorStamp {
  /** Token fingerprint, or `null`. */
  session: string | null;
  /** Principal fingerprint; absent without `getPrincipal`. */
  owner?: string | null;
}

/** The persisted queue the reporter drains. */
export interface AppErrorQueue {
  /** Every waiting entry, oldest first. */
  entries: () => AppErrorQueueEntry[];
  /**
   * Add a report, folding it into an identical waiting one with the same stamp.
   *
   * @param report - The fitted report.
   * @param stamp - Who was signed in when it was raised.
   * @returns How many entries the size ceiling evicted (0 or 1).
   */
  push: (report: AppErrorReportSchema, stamp: AppErrorStamp) => number;
  /** Whether `entry` is still waiting — `false` once sent, dropped or cleared. */
  has: (entry: AppErrorQueueEntry) => boolean;
  /**
   * Drop `entry` — the one just sent, or refused for good.
   *
   * Matched by content and owner, not by position: a report raised while the
   * send was in flight may have evicted the head, and dropping "the first
   * entry" would then throw away a report nobody sent.
   */
  remove: (entry: AppErrorQueueEntry) => void;
  /** Drop everything. */
  clear: () => void;
  /**
   * Settles once the persisted entries have been read: at once with a
   * synchronous store, after the first `getItem` with an async one.
   */
  ready: Promise<void>;
}

/**
 * Whether two reports describe the same failure on the same build.
 *
 * @param a - A waiting report.
 * @param b - The incoming report.
 * @returns `true` when `code`, `message` and `app_version` all match.
 */
function sameReport(a: AppErrorReportSchema, b: AppErrorReportSchema): boolean {
  return a.code === b.code && a.message === b.message && a.app_version === b.app_version;
}

/**
 * Whether a waiting entry holds this report with this stamp.
 *
 * The stamp is part of the identity on purpose: folding B's report into A's
 * waiting one would send B's occurrences under A's name, which is the
 * misattribution the stamp exists to prevent.
 *
 * @param entry - A waiting entry.
 * @param other - The report and stamp to match; a missing field matches only a
 *   missing field, so legacy entries keep to themselves.
 * @returns `true` when report, session and owner all match.
 */
function holds(
  entry: AppErrorQueueEntry,
  other: Pick<AppErrorQueueEntry, 'report' | 'session' | 'owner'>
): boolean {
  return (
    sameReport(entry.report, other.report) &&
    entry.session === other.session &&
    entry.owner === other.owner
  );
}

/**
 * Parse a stored queue, treating anything unreadable as empty.
 *
 * @param raw - The stored JSON, or `null`.
 * @returns The waiting entries.
 */
function parseEntries(raw: string | null): AppErrorQueueEntry[] {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as AppErrorQueueEntry[]) : [];
  } catch {
    return [];
  }
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return typeof (value as PromiseLike<unknown> | null)?.then === 'function';
}

/**
 * Fold `later` into `earlier` (identical entries add their counts) and keep
 * the newest `maxEntries`.
 */
function mergeEntries(
  earlier: AppErrorQueueEntry[],
  later: AppErrorQueueEntry[],
  maxEntries: number
): AppErrorQueueEntry[] {
  const merged = earlier.map((entry) => ({ ...entry }));
  for (const entry of later) {
    const existing = merged.find((candidate) => holds(candidate, entry));
    if (existing) existing.count += entry.count;
    else merged.push(entry);
  }
  return merged.slice(Math.max(0, merged.length - maxEntries));
}

/**
 * Build the persisted queue of error reports waiting to be sent.
 *
 * Two rules bound it, because it fills exactly when the device is offline and
 * something is failing repeatedly:
 *
 * - **Identical reports from the same owner fold.** A failure in a loop raises the same report a
 *   hundred times; it is stored once with a `count`, instead of pushing every
 *   other failure out of the queue.
 * - **A ceiling evicts the oldest.** The newest report is the one closest to
 *   what the user is looking at.
 *
 * Every write is best-effort: with storage unavailable or full, the queue keeps
 * working in memory for the session.
 *
 * Native extension: `storage` may also be an async `StorageAdapter` (e.g.
 * `createExpoStorage()`), detected by `getItem` returning a promise. The queue
 * then works in memory at once, hydrates from the store in the background
 * (persisted entries first, reports raised meanwhile folded in after them),
 * and writes through asynchronously, in order. Nothing is written before
 * hydration, so a fresh launch cannot overwrite the previous launch's queue;
 * a `clear()` before hydration also discards what was persisted.
 *
 * @param storage - Backing store (sync or async), or `null` to keep the queue in memory only.
 * @param key - Storage key.
 * @param maxEntries - Ceiling on distinct waiting reports.
 * @returns The queue.
 *
 * @tempest-limits empty-catch — `setItem` throws on quota exhaustion and in
 * Safari private mode; the in-memory copy is the fallback, and a reporter has no
 * one to tell.
 */
export function createAppErrorQueue(
  storage: AppErrorQueueStorage | StorageAdapter | null,
  key: string,
  maxEntries: number
): AppErrorQueue {
  let memory: AppErrorQueueEntry[] = [];
  let hydrated = true;
  let asyncStore = false;
  let clearedEarly = false;
  let writes: Promise<unknown> = Promise.resolve();
  let ready: Promise<void> = Promise.resolve();

  const save = (): void => {
    if (!storage || !hydrated) return;
    const snapshot = memory.length === 0 ? null : JSON.stringify(memory);
    const write = (): unknown =>
      snapshot === null ? storage.removeItem(key) : storage.setItem(key, snapshot);
    if (asyncStore) {
      writes = writes.then(write).catch(() => undefined);
      return;
    }
    try {
      write();
    } catch {
      return;
    }
  };

  if (storage) {
    let raw: unknown = null;
    try {
      raw = storage.getItem(key);
    } catch {
      raw = null;
    }
    if (isThenable(raw)) {
      asyncStore = true;
      hydrated = false;
      ready = Promise.resolve(raw)
        .then(
          (value) => parseEntries(typeof value === 'string' ? value : null),
          () => []
        )
        .then((persisted) => {
          hydrated = true;
          if (!clearedEarly) memory = mergeEntries(persisted, memory, maxEntries);
          save();
        });
    } else {
      memory = parseEntries(typeof raw === 'string' ? raw : null);
    }
  }

  return {
    entries: () => [...memory],
    push(report, stamp) {
      const incoming: AppErrorQueueEntry = { report, count: 1, ...stamp };
      const existing = memory.find((entry) => holds(entry, incoming));
      let evicted = 0;
      if (existing) {
        existing.count += 1;
      } else {
        memory.push(incoming);
        if (memory.length > maxEntries) {
          memory = memory.slice(memory.length - maxEntries);
          evicted = 1;
        }
      }
      save();
      return evicted;
    },
    has: (target) => memory.some((entry) => holds(entry, target)),
    remove(target) {
      memory = memory.filter((entry) => !holds(entry, target));
      save();
    },
    clear() {
      memory = [];
      if (!hydrated) clearedEarly = true;
      save();
    },
    ready,
  };
}
