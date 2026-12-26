import type { LogEntry, LoggerSink } from './logger';

/** Minimal WebSocket contract used by {@link createWebSocketLogSink}. */
export interface WebSocketLike {
  readonly readyState: number;
  onopen: ((event: unknown) => void) | null;
  onclose: ((event: unknown) => void) | null;
  onerror: ((event: unknown) => void) | null;
  send: (data: string) => void;
  close: () => void;
}

/** Options accepted by {@link createWebSocketLogSink}. */
export interface WebSocketLogSinkOptions {
  /** Destination WebSocket URL (for example `ws://10.0.2.2:9090/logs`). */
  url: string;
  /** Custom WebSocket factory; defaults to `globalThis.WebSocket`. */
  socketFactory?: (url: string) => WebSocketLike;
  /** Maximum entries queued while disconnected before dropping the oldest. */
  maxQueue?: number;
  /** Delay before reconnecting after close in ms. `0` disables reconnect. */
  reconnectDelayMs?: number;
  /** Maximum consecutive reconnect attempts. Defaults to `10`. */
  maxReconnectAttempts?: number;
  /** Serializes a {@link LogEntry} to a text frame. Defaults to `JSON.stringify`. */
  serializer?: (entry: LogEntry) => string;
  /** When `false`, the sink becomes a no-op and opens no socket. */
  enabled?: boolean;
  /** Optional observer invoked when connecting or sending fails. */
  onError?: (error: unknown) => void;
}

/** Controller returned by {@link createWebSocketLogSink}. */
export interface WebSocketLogSink {
  /** Sink to pass to `createLogger({ sinks: [ws.sink] })`. */
  sink: LoggerSink;
  /** Opens the WebSocket connection if not already active. */
  connect: () => void;
  /** Closes the socket, cancels pending reconnects and stops auto-reconnect. */
  close: () => void;
  /** Returns `true` when the underlying socket is in the OPEN state. */
  isConnected: () => boolean;
  /** Number of serialized entries waiting to be flushed. */
  queuedCount: () => number;
}

/** Options accepted by {@link createHttpLogSink}. */
export interface HttpLogSinkOptions {
  /** Destination HTTP endpoint accepting JSON `{ entries: LogEntry[] }`. */
  url: string;
  /** Extra HTTP headers sent with every batch. */
  headers?: Record<string, string>;
  /** Flush immediately once this many entries are queued. Defaults to `20`. */
  batchSize?: number;
  /** Periodic flush interval in ms. `0` disables the timer. Defaults to `2000`. */
  flushIntervalMs?: number;
  /** Maximum entries retained while offline before dropping the oldest. */
  maxQueue?: number;
  /** Custom fetch implementation; defaults to `globalThis.fetch`. */
  fetchFn?: typeof fetch;
  /** When `false`, the sink becomes a no-op and schedules no timer. */
  enabled?: boolean;
  /** Optional observer invoked when a batch POST fails. */
  onError?: (error: unknown) => void;
}

/** Controller returned by {@link createHttpLogSink}. */
export interface HttpLogSink {
  /** Sink to pass to `createLogger({ sinks: [http.sink] })`. */
  sink: LoggerSink;
  /** Immediately sends any queued entries. */
  flush: () => Promise<void>;
  /** Clears timers and stops automatic flushing. */
  dispose: () => void;
  /** Number of entries currently waiting in the queue. */
  pendingCount: () => number;
}

const WS_OPEN = 1;
const DEFAULT_WS_MAX_QUEUE = 200;
const DEFAULT_RECONNECT_DELAY_MS = 2000;
const DEFAULT_MAX_RECONNECT_ATTEMPTS = 10;
const DEFAULT_HTTP_BATCH_SIZE = 20;
const DEFAULT_HTTP_FLUSH_INTERVAL_MS = 2000;
const DEFAULT_HTTP_MAX_QUEUE = 500;

function defaultSocketFactory(url: string): WebSocketLike {
  if (typeof globalThis.WebSocket !== 'function') {
    throw new Error('WebSocket is not available in this runtime');
  }
  return new globalThis.WebSocket(url) as unknown as WebSocketLike;
}

/**
 * Creates a real-time WebSocket sink that streams structured log entries to a
 * local dev server or remote collector. Entries emitted while disconnected are
 * queued in a bounded FIFO buffer and flushed as soon as the socket opens.
 *
 * Transport failures are isolated and reported via `onError` so logging never
 * crashes the app.
 *
 * @param options - Connection, queueing and retry configuration.
 * @returns A {@link WebSocketLogSink} with the `sink` function and lifecycle controls.
 */
export function createWebSocketLogSink(options: WebSocketLogSinkOptions): WebSocketLogSink {
  const enabled = options.enabled ?? true;
  if (!enabled) {
    return {
      sink: () => undefined,
      connect: () => undefined,
      close: () => undefined,
      isConnected: () => false,
      queuedCount: () => 0,
    };
  }

  const factory = options.socketFactory ?? defaultSocketFactory;
  const maxQueue = Math.max(1, options.maxQueue ?? DEFAULT_WS_MAX_QUEUE);
  const reconnectDelayMs = Math.max(0, options.reconnectDelayMs ?? DEFAULT_RECONNECT_DELAY_MS);
  const maxReconnectAttempts = Math.max(0, options.maxReconnectAttempts ?? DEFAULT_MAX_RECONNECT_ATTEMPTS);
  const serializer = options.serializer ?? ((entry: LogEntry) => JSON.stringify(entry));

  let socket: WebSocketLike | null = null;
  let closedByUser = false;
  let reconnectAttempts = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  const queue: string[] = [];

  function reportError(error: unknown): void {
    options.onError?.(error);
  }

  function clearReconnectTimer(): void {
    if (reconnectTimer !== null) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function enqueue(payload: string): void {
    if (queue.length >= maxQueue) {
      queue.shift();
    }
    queue.push(payload);
  }

  function flush(): void {
    if (!socket || socket.readyState !== WS_OPEN) return;
    while (queue.length > 0) {
      const payload = queue[0];
      try {
        socket.send(payload);
        queue.shift();
      } catch (error) {
        reportError(error);
        break;
      }
    }
  }

  function scheduleReconnect(): void {
    if (closedByUser || reconnectDelayMs === 0) return;
    if (reconnectAttempts >= maxReconnectAttempts) return;
    clearReconnectTimer();
    const delay = reconnectDelayMs * Math.min(2 ** reconnectAttempts, 8);
    reconnectAttempts += 1;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, delay);
  }

  function connect(): void {
    if (socket && socket.readyState <= WS_OPEN) return;
    closedByUser = false;
    clearReconnectTimer();
    try {
      const next = factory(options.url);
      socket = next;
      next.onopen = () => {
        reconnectAttempts = 0;
        flush();
      };
      next.onclose = () => {
        if (socket === next) {
          socket = null;
        }
        scheduleReconnect();
      };
      next.onerror = (event) => {
        reportError(event);
      };
    } catch (error) {
      socket = null;
      reportError(error);
      scheduleReconnect();
    }
  }

  function close(): void {
    closedByUser = true;
    clearReconnectTimer();
    if (socket) {
      const active = socket;
      socket = null;
      active.onopen = null;
      active.onclose = null;
      active.onerror = null;
      try {
        active.close();
      } catch (error) {
        reportError(error);
      }
    }
  }

  function sink(entry: LogEntry): void {
    let payload: string;
    try {
      payload = serializer(entry);
    } catch (error) {
      reportError(error);
      return;
    }

    if (socket && socket.readyState === WS_OPEN) {
      try {
        socket.send(payload);
        return;
      } catch (error) {
        reportError(error);
      }
    }

    enqueue(payload);
    if (!closedByUser && !socket) {
      connect();
    }
  }

  return {
    sink,
    connect,
    close,
    isConnected: () => socket !== null && socket.readyState === WS_OPEN,
    queuedCount: () => queue.length,
  };
}

/**
 * Creates a batched HTTP sink that posts `{ entries: LogEntry[] }` as JSON.
 * Flushes when `batchSize` is reached or every `flushIntervalMs`.
 *
 * Network errors are caught and passed to `onError` so logging never throws.
 *
 * @param options - Endpoint, batching and timer configuration.
 * @returns An {@link HttpLogSink} with the `sink` function, `flush` and `dispose`.
 */
export function createHttpLogSink(options: HttpLogSinkOptions): HttpLogSink {
  const enabled = options.enabled ?? true;
  if (!enabled) {
    return {
      sink: () => undefined,
      flush: async () => undefined,
      dispose: () => undefined,
      pendingCount: () => 0,
    };
  }

  const batchSize = Math.max(1, options.batchSize ?? DEFAULT_HTTP_BATCH_SIZE);
  const flushIntervalMs = Math.max(0, options.flushIntervalMs ?? DEFAULT_HTTP_FLUSH_INTERVAL_MS);
  const maxQueue = Math.max(1, options.maxQueue ?? DEFAULT_HTTP_MAX_QUEUE);
  const fetchFn = options.fetchFn ?? globalThis.fetch;

  let queue: LogEntry[] = [];
  let flushing = false;
  let timer: ReturnType<typeof setInterval> | null = null;

  async function flush(): Promise<void> {
    if (flushing || queue.length === 0) return;
    if (typeof fetchFn !== 'function') {
      options.onError?.(new Error('fetch is not available in this runtime'));
      return;
    }

    flushing = true;
    const batch = queue.splice(0, batchSize);
    try {
      const response = await fetchFn(options.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        body: JSON.stringify({ entries: batch }),
      });
      if (!response.ok) {
        options.onError?.(new Error(`Log HTTP sink responded with ${response.status}`));
      }
    } catch (error) {
      options.onError?.(error);
    } finally {
      flushing = false;
    }
  }

  function startTimer(): void {
    if (flushIntervalMs === 0 || timer !== null) return;
    timer = setInterval(() => {
      void flush();
    }, flushIntervalMs);
  }

  function dispose(): void {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function sink(entry: LogEntry): void {
    if (queue.length >= maxQueue) {
      queue.shift();
    }
    queue.push(entry);
    startTimer();
    if (queue.length >= batchSize) {
      void flush();
    }
  }

  return {
    sink,
    flush,
    dispose,
    pendingCount: () => queue.length,
  };
}
