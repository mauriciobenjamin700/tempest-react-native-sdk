import type { SchemaIssue, SchemaLike } from '../utils/schema-like';

import type { WebSocketLostReason } from './resilience';

/** Connection status of {@link createWebSocket}. Same values as the web SDK. */
export type WebSocketStatus = 'idle' | 'connecting' | 'open' | 'closing' | 'closed' | 'error';

/** Payload types a React Native `WebSocket` can send. */
export type WebSocketPayload = string | ArrayBuffer | ArrayBufferView | Blob;

/** One decoded frame. */
export interface WebSocketMessage<T> {
  /** Parsed payload: validated when `schema` is set, JSON-decoded when possible, raw string otherwise. */
  data: T;
  /** The original message event. On native it is React Native's `WebSocketMessageEvent`. */
  raw: WebSocketMessageEvent;
}

/**
 * Options of {@link createWebSocket}. Same names and defaults as the web SDK.
 *
 * Platform divergences: payloads are typed {@link WebSocketPayload} (what React
 * Native's socket accepts) instead of `string | Blob | BufferSource`; events
 * are React Native's `WebSocketMessageEvent` / `WebSocketCloseEvent`; `waitForOnline` reads `expo-network` on Android/iOS
 * because `navigator.onLine` does not exist there.
 */
export interface CreateWebSocketOptions<T> {
  /** Subprotocol(s) forwarded to the `WebSocket` constructor. */
  protocols?: string | string[];
  /** Max reconnect attempts. Default: 10. Pass 0 to disable. */
  maxRetries?: number;
  /** Initial backoff (ms). Doubles each attempt, capped at `maxBackoff`. Default: 1000. */
  initialBackoff?: number;
  /** Maximum backoff (ms). Default: 30000. */
  maxBackoff?: number;
  /** Fraction of each backoff delay added at random, 0 to 1. Default: 0.3. */
  jitter?: number;
  /**
   * How long one handshake may stay `CONNECTING` before it is abandoned and
   * retried (ms). Default: 8000. Pass 0 to disable. A socket on a bad mobile
   * link hangs instead of failing, firing no event at all.
   */
  handshakeTimeout?: number;
  /**
   * Silence tolerated on an open socket before the link is treated as dead
   * (ms). Default: 0 (off). Re-armed by any inbound frame. Use about 2.5x the
   * server ping interval.
   */
  silenceTimeout?: number;
  /**
   * Suspend the retry schedule while the device is offline and resume when it
   * comes back. Default: true. On Android/iOS it reads the optional peer
   * `expo-network`, loaded only when this is on; without it the device counts
   * as always online and a development build warns once.
   */
  waitForOnline?: boolean;
  /** Ping interval (ms). Default: 0 (disabled). Leave off against `tempest-fastapi-sdk`. */
  pingInterval?: number;
  /** Payload sent on each ping. Default: `JSON.stringify({ type: "ping" })`. */
  pingPayload?: WebSocketPayload;
  /** Reply to a server `{"type":"ping"}` with `pongPayload`. Default: true. */
  respondToPing?: boolean;
  /** Payload sent in reply to a server ping. Default: `JSON.stringify({ type: "pong" })`. */
  pongPayload?: WebSocketPayload;
  /** Buffer payloads sent while closed and flush them on the next open. Default: false. */
  queueWhileClosed?: boolean;
  /** Cap on buffered payloads when `queueWhileClosed` is on. Default: 100. */
  maxQueuedMessages?: number;
  /**
   * Who is signed in right now (a stable, non-secret id). A buffered payload
   * is sent on reconnect only while the same principal is signed in.
   */
  getPrincipal?: () => string | number | null | undefined;
  /** Parse incoming frames. Default: JSON with raw-string fallback. */
  parser?: (raw: string) => T;
  /** A frame was not valid JSON and no `parser` was supplied; the frame is dropped. */
  onParseError?: (error: unknown, raw: string) => void;
  /** Schema (Standard Schema or `.safeParse`) every decoded frame must satisfy. Must be synchronous. */
  schema?: SchemaLike<T>;
  /** A frame was decoded but `schema` refused it, so it was dropped. */
  onValidationError?: (issues: SchemaIssue[], raw: string) => void;
  /** The socket opened. */
  onOpen?: (event: Event) => void;
  /** A frame was delivered. */
  onMessage?: (message: WebSocketMessage<T>) => void;
  /** The socket closed. */
  onClose?: (event: WebSocketCloseEvent) => void;
  /** The socket reported an error. */
  onError?: (event: Event) => void;
  /** The status changed. */
  onStatusChange?: (status: WebSocketStatus) => void;
  /** A retry has been scheduled. `attempt` is 1-based, `total` is `maxRetries`. */
  onReconnecting?: (attempt: number, total: number) => void;
  /** The socket is back up after at least one retry; re-subscribe here. */
  onReconnected?: () => void;
  /** No further attempt will be made: `"rejected"` (4400 to 4499 minus 4408) or `"exhausted"`. */
  onLost?: (reason: WebSocketLostReason) => void;
}

/** Controller returned by {@link createWebSocket}. */
export interface WebSocketController {
  /** Send a payload over the current connection, or queue it with `queueWhileClosed`. */
  send: (payload: WebSocketPayload) => boolean;
  /** Close the connection and stop reconnecting. */
  close: (code?: number, reason?: string) => void;
  /** Force an immediate reconnect, resetting the retry counter. */
  reconnect: () => void;
  /** Change the silence watchdog at runtime, in ms. `0` disables it. */
  setSilenceTimeout: (ms: number) => void;
  /**
   * Resolves on the first successful open; rejects with a `WebSocketOpenError`
   * (`code` `websocket_closed`, `websocket_rejected` or `websocket_exhausted`)
   * when closed or lost before ever opening.
   */
  opened: Promise<void>;
  /** Current connection status. */
  readonly status: WebSocketStatus;
}
