import type { SchemaIssue, SchemaLike } from '@/services/utils/schema-like';

/** Connection status of {@link createEventStream}. Same values as the web SDK. */
export type EventStreamStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error';

/**
 * Where the stream connects: a fixed URL, or a function resolved again before
 * every connection (for short-lived credentials such as a `?ticket=`).
 */
export type EventStreamUrl = string | (() => string | Promise<string>);

/**
 * Identifies the session a stream belongs to (user id, auth epoch, `null`
 * when signed out). A primitive so the hook can list it in effect deps.
 */
export type SessionKey = string | number | boolean | null | undefined;

/**
 * The raw event behind a delivered message.
 *
 * Platform divergence: the web SDK hands the browser's `MessageEvent`. React
 * Native has no `EventSource`, so the stream is parsed from a fetch body and
 * this plain object carries the same fields.
 */
export interface EventStreamRawEvent {
  /** Event name. */
  type: string;
  /** The `data:` payload as text. */
  data: string;
  /** Last event id seen on the stream, `""` when none. */
  lastEventId: string;
}

/** One delivered message. */
export interface EventStreamMessage<T> {
  /** Server-named event (default `"message"`). */
  event: string;
  /** Parsed payload: validated when `schema` is set, JSON-decoded when possible, raw string otherwise. */
  data: T;
  /** Server-supplied id, if any. */
  id?: string;
  /** Raw event for advanced cases. */
  raw: EventStreamRawEvent;
}

/**
 * The connection failed: the request threw, answered a non-2xx status, or the
 * server ended the body. `status` is set for an HTTP answer.
 */
export interface EventStreamError extends Error {
  /** HTTP status of a non-2xx answer. */
  status?: number;
}

/**
 * Options of {@link createEventStream}. Same names and defaults as the web SDK.
 *
 * Platform divergences: `onError` receives an {@link EventStreamError}
 * instead of a DOM `Event`; `headers` is an addition the browser
 * `EventSource` cannot offer (send `Authorization` directly instead of a
 * ticket in the URL).
 */
export interface CreateEventStreamOptions<T> {
  /** Send cookies with the request (`credentials: "include"`). Default: false. */
  withCredentials?: boolean;
  /** Extra request headers. Native addition. */
  headers?: Record<string, string>;
  /** Subscribe to named events in addition to `message`. */
  namedEvents?: readonly string[];
  /** Treat these named events as heartbeat-only (no callback). Default: `["ping"]`. */
  heartbeatEvents?: readonly string[];
  /** Max reconnect attempts. Default: 10. Pass 0 to disable reconnect. */
  maxRetries?: number;
  /** Initial backoff in ms; doubles per attempt, capped at `maxBackoff`. Default: 1000. */
  initialBackoff?: number;
  /** Maximum backoff in ms. Default: 30000. */
  maxBackoff?: number;
  /** Parse `data`. Defaults to JSON with raw-string fallback. */
  parser?: (raw: string) => T;
  /** A frame was not valid JSON and no `parser` was supplied; the frame is dropped. */
  onParseError?: (error: unknown, raw: string) => void;
  /** Schema every decoded frame must satisfy (synchronous). */
  schema?: SchemaLike<T>;
  /** A frame was decoded but `schema` refused it, so it was dropped. */
  onValidationError?: (issues: SchemaIssue[], raw: string) => void;
  /** The URL function threw or rejected, so no connection was attempted. */
  onUrlError?: (error: unknown) => void;
  /**
   * Read the current session key. A frame that arrives after it changed is
   * dropped and the stream reconnects for the session now current.
   */
  sessionKey?: () => SessionKey;
  /** Whether a URL-resolution failure is worth another attempt. Default: always. */
  shouldRetryUrl?: (error: unknown) => boolean;
  /** The stream opened (2xx answer received). */
  onOpen?: () => void;
  /** A frame was delivered. */
  onMessage?: (message: EventStreamMessage<T>) => void;
  /** The connection failed or ended; a reconnect follows unless the budget is spent. */
  onError?: (error: EventStreamError) => void;
  /** The status changed. */
  onStatusChange?: (status: EventStreamStatus) => void;
}

/** Controller returned by {@link createEventStream}. */
export interface EventStreamController {
  /** Close the stream and stop reconnecting. */
  close: () => void;
  /** Force an immediate reconnect, resetting the retry counter. */
  reconnect: () => void;
  /** Current connection status. */
  readonly status: EventStreamStatus;
}
