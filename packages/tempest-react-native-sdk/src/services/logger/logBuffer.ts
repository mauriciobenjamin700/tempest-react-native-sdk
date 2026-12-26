import type { LogEntry, LoggerSink, LogLevel } from './logger';

/** A {@link LogEntry} stored in a {@link LogBuffer}, assigned a monotonic id. */
export interface StoredLogEntry extends LogEntry {
  id: number;
}

/** Options accepted by {@link createLogBuffer}. */
export interface LogBufferOptions {
  /** Maximum number of entries retained in memory before dropping the oldest. */
  maxEntries?: number;
}

/** Filter applied by {@link filterLogEntries} and {@link useLogEntries}. */
export interface LogFilter {
  /** Minimum severity to include. Defaults to `'debug'` (all levels). */
  level?: LogLevel;
  /** Case-insensitive substring matched against the `[namespace]` prefix. */
  namespace?: string;
  /** Case-insensitive substring matched against message and JSON context. */
  query?: string;
}

/** In-memory ring buffer of structured log entries with live subscriptions. */
export interface LogBuffer {
  readonly maxEntries: number;
  readonly size: number;
  push: (entry: LogEntry) => StoredLogEntry;
  getEntries: () => readonly StoredLogEntry[];
  clear: () => void;
  subscribe: (listener: () => void) => () => void;
}

const LEVELS: readonly LogLevel[] = ['debug', 'info', 'warn', 'error'];

const DEFAULT_MAX_ENTRIES = 500;

/**
 * Formats a timestamp as `HH:MM:SS.mmm` in local time for compact display.
 *
 * @param timestamp - Epoch milliseconds from a {@link LogEntry}.
 * @returns Clock string suitable for a monospace log row.
 */
export function formatLogTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

/**
 * Safely serializes an entry context for display, search or export.
 *
 * @param context - Optional structured context object.
 * @returns Compact JSON string, or a placeholder when serialization fails.
 */
export function serializeLogContext(context: Record<string, unknown> | undefined): string {
  if (!context) return '';
  try {
    return JSON.stringify(context);
  } catch {
    return '[unserializable context]';
  }
}

/**
 * Formats a single {@link LogEntry} as a readable line for clipboard or export.
 *
 * @param entry - Structured log record.
 * @returns Single-line representation with time, level, message and context.
 */
export function formatLogEntry(entry: LogEntry): string {
  const time = formatLogTimestamp(entry.timestamp);
  const level = entry.level.toUpperCase().padEnd(5, ' ');
  const context = serializeLogContext(entry.context);
  return context ? `${time} [${level}] ${entry.message} ${context}` : `${time} [${level}] ${entry.message}`;
}

/**
 * Filters a list of stored log entries by minimum level, namespace and text query.
 *
 * @param entries - Stored entries from a {@link LogBuffer}.
 * @param filter - Optional filter criteria.
 * @returns Matching entries in their original order.
 */
export function filterLogEntries(
  entries: readonly StoredLogEntry[],
  filter?: LogFilter
): StoredLogEntry[] {
  if (!filter) return entries.slice();
  const minRank = filter.level ? LEVELS.indexOf(filter.level) : 0;
  const nsQuery = filter.namespace?.trim().toLowerCase() ?? '';
  const textQuery = filter.query?.trim().toLowerCase() ?? '';

  return entries.filter((entry) => {
    if (LEVELS.indexOf(entry.level) < minRank) return false;
    if (nsQuery) {
      const match = entry.message.match(/^\[([^\]]+)\]/);
      const ns = match ? match[1].toLowerCase() : '';
      if (!ns.includes(nsQuery)) return false;
    }
    if (textQuery) {
      const msgMatch = entry.message.toLowerCase().includes(textQuery);
      if (msgMatch) return true;
      const ctx = serializeLogContext(entry.context).toLowerCase();
      if (!ctx.includes(textQuery)) return false;
    }
    return true;
  });
}

/**
 * Creates a bounded in-memory ring buffer that notifies subscribers on every
 * push or clear. Designed to pair with {@link createBufferSink},
 * {@link useLogEntries}, {@link LogViewer} and {@link LogOverlay}.
 *
 * Each mutation produces a new snapshot array reference so React's
 * `useSyncExternalStore` detects updates without extra cloning.
 *
 * @param options - Buffer capacity configuration.
 * @returns A {@link LogBuffer} instance.
 */
export function createLogBuffer(options: LogBufferOptions = {}): LogBuffer {
  const maxEntries = Math.max(1, Math.floor(options.maxEntries ?? DEFAULT_MAX_ENTRIES));
  let nextId = 1;
  let snapshot: readonly StoredLogEntry[] = [];
  const listeners = new Set<() => void>();

  function notify(): void {
    for (const listener of listeners) {
      listener();
    }
  }

  return {
    maxEntries,
    get size(): number {
      return snapshot.length;
    },
    push(entry: LogEntry): StoredLogEntry {
      const stored: StoredLogEntry = {
        ...entry,
        id: nextId++,
      };
      if (snapshot.length >= maxEntries) {
        snapshot = [...snapshot.slice(snapshot.length - maxEntries + 1), stored];
      } else {
        snapshot = [...snapshot, stored];
      }
      notify();
      return stored;
    },
    getEntries(): readonly StoredLogEntry[] {
      return snapshot;
    },
    clear(): void {
      if (snapshot.length === 0) return;
      snapshot = [];
      notify();
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/**
 * Creates a {@link LoggerSink} that appends every received entry to a
 * {@link LogBuffer}.
 *
 * @param buffer - Target ring buffer.
 * @returns A sink ready to pass to `createLogger({ sinks: [...] })`.
 */
export function createBufferSink(buffer: LogBuffer): LoggerSink {
  return (entry: LogEntry): void => {
    buffer.push(entry);
  };
}
