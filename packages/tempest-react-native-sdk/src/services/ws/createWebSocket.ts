import { watchConnectivity, type ConnectivityWatch } from './connectivity';
import { WebSocketOpenError } from './errors';
import { decodeFrame } from './jsonFrame';
import { ownerFingerprint } from './ownerFingerprint';
import {
  backoffDelay,
  isRejectionCloseCode,
  shouldRetryClose,
  type WebSocketLostReason,
} from './resilience';
import type {
  CreateWebSocketOptions,
  WebSocketController,
  WebSocketPayload,
  WebSocketStatus,
} from './types';

const CONNECTING = 0;
const OPEN = 1;

/**
 * Whether a decoded frame is the server heartbeat ping.
 *
 * @param data - The decoded payload.
 * @returns `true` for `{ type: "ping" }`.
 */
function isServerPing(data: unknown): boolean {
  return typeof data === 'object' && data !== null && (data as { type?: unknown }).type === 'ping';
}

/**
 * Whether a raw frame is a server ping, read from the wire text so a ping the
 * app schema refuses is still answered.
 *
 * @param raw - The frame body.
 * @returns Whether a `pong` is owed.
 */
function isServerPingFrame(raw: string): boolean {
  if (!raw.includes('"ping"')) return false;
  try {
    return isServerPing(JSON.parse(raw));
  } catch {
    return false;
  }
}

/**
 * Open a WebSocket that survives a bad network: exponential backoff with
 * jitter, a handshake timeout, a silence watchdog, optional heartbeat pings,
 * typed JSON parsing and an optional send queue. Port of the web SDK
 * `createWebSocket` with the same options and controller.
 *
 * Platform notes: React Native's global `WebSocket` is used on every
 * platform; offline detection for `waitForOnline` comes from `expo-network`
 * on Android/iOS. React Native may report `wasClean` as `undefined`, which is
 * treated as an unclean close and therefore retried.
 *
 * @param url - Full ws:// or wss:// URL.
 * @param options - Connection configuration and callbacks.
 * @returns Controller exposing `send`, `close`, `reconnect`, `setSilenceTimeout`, `opened` and `status`.
 *
 * @example
 * const socket = createWebSocket(url, {
 *   silenceTimeout: 75_000,
 *   onReconnected: () => refetchEverything(),
 *   onLost: (reason) => setBanner(reason === 'rejected' ? 'Acesso negado' : 'Sem conexão'),
 * });
 * await socket.opened;
 */
export function createWebSocket<T = unknown>(
  url: string,
  options: CreateWebSocketOptions<T> = {}
): WebSocketController {
  const {
    protocols,
    maxRetries = 10,
    initialBackoff = 1000,
    maxBackoff = 30000,
    jitter = 0.3,
    handshakeTimeout = 8000,
    silenceTimeout = 0,
    waitForOnline = true,
    pingInterval = 0,
    pingPayload = JSON.stringify({ type: 'ping' }),
    respondToPing = true,
    pongPayload = JSON.stringify({ type: 'pong' }),
    queueWhileClosed = false,
    maxQueuedMessages = 100,
    getPrincipal,
    parser,
    onParseError,
    schema,
    onValidationError,
    onOpen,
    onMessage,
    onClose,
    onError,
    onStatusChange,
    onReconnecting,
    onReconnected,
    onLost,
  } = options;

  let socket: WebSocket | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;
  let handshakeTimer: ReturnType<typeof setTimeout> | null = null;
  let silenceTimer: ReturnType<typeof setTimeout> | null = null;
  let network: ConnectivityWatch | null = null;
  let waitingForNetwork = false;
  let silenceWindow = silenceTimeout;
  let retries = 0;
  let status: WebSocketStatus = 'idle';
  let closed = false;
  let everOpened = false;
  const outbox: { payload: WebSocketPayload; owner: string | null }[] = [];

  let settleOpen: (() => void) | null = null;
  let failOpen: ((error: Error) => void) | null = null;
  const opened = new Promise<void>((resolve, reject) => {
    settleOpen = resolve;
    failOpen = reject;
  });
  opened.catch(() => undefined);

  function watchNetwork(): void {
    if (!waitForOnline || network) return;
    network = watchConnectivity(() => {
      if (!waitingForNetwork || closed) return;
      waitingForNetwork = false;
      connect();
    });
  }

  function unwatchNetwork(): void {
    waitingForNetwork = false;
    network?.dispose();
    network = null;
  }

  function currentOwner(): string | null {
    if (!getPrincipal) return null;
    try {
      return ownerFingerprint('p', getPrincipal());
    } catch {
      return null;
    }
  }

  function flushOutbox(ws: WebSocket): void {
    const owner = currentOwner();
    while (outbox.length > 0 && ws.readyState === OPEN) {
      const queued = outbox.shift()!;
      if (getPrincipal && queued.owner !== owner) continue;
      ws.send(queued.payload);
    }
  }

  function setStatus(next: WebSocketStatus): void {
    if (status === next) return;
    status = next;
    onStatusChange?.(next);
  }

  function clearTimer(timer: ReturnType<typeof setTimeout> | null): null {
    if (timer) clearTimeout(timer);
    return null;
  }

  function clearPing(): void {
    if (pingTimer) clearInterval(pingTimer);
    pingTimer = null;
  }

  function startPing(): void {
    if (pingInterval <= 0) return;
    clearPing();
    pingTimer = setInterval(() => {
      if (socket?.readyState === OPEN) socket.send(pingPayload);
    }, pingInterval);
  }

  function armSilence(): void {
    silenceTimer = clearTimer(silenceTimer);
    if (closed || silenceWindow <= 0) return;
    silenceTimer = setTimeout(onSilence, silenceWindow);
  }

  function onSilence(): void {
    silenceTimer = clearTimer(silenceTimer);
    if (closed || !socket) return;
    detach(socket);
    socket = null;
    setStatus('closed');
    scheduleReconnect();
  }

  function abandonHandshake(ws: WebSocket): void {
    handshakeTimer = clearTimer(handshakeTimer);
    if (closed || ws.readyState !== CONNECTING) return;
    detach(ws);
    if (socket === ws) socket = null;
    setStatus('closed');
    scheduleReconnect();
  }

  function detach(ws: WebSocket): void {
    ws.onopen = null;
    ws.onmessage = null;
    ws.onerror = null;
    ws.onclose = null;
    try {
      ws.close();
    } catch {
      return;
    }
  }

  function lose(reason: WebSocketLostReason): void {
    silenceTimer = clearTimer(silenceTimer);
    handshakeTimer = clearTimer(handshakeTimer);
    unwatchNetwork();
    if (reason === 'rejected') closed = true;
    setStatus('error');
    if (!everOpened && failOpen) {
      const reject = failOpen;
      failOpen = null;
      settleOpen = null;
      reject(new WebSocketOpenError(`websocket_${reason}`));
    }
    onLost?.(reason);
  }

  function scheduleReconnect(): void {
    if (closed) return;
    if (retries >= maxRetries) {
      lose('exhausted');
      return;
    }
    const delay = backoffDelay(retries, { initialBackoff, maxBackoff, jitter });
    retries += 1;
    onReconnecting?.(retries, maxRetries);
    if (network?.isOffline()) {
      waitingForNetwork = true;
      return;
    }
    retryTimer = setTimeout(connect, delay);
  }

  function closeSocket(ws: WebSocket, code?: number, reason?: string): void {
    if (ws.readyState === CONNECTING) {
      ws.onopen = () => ws.close(code, reason);
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      return;
    }
    ws.close(code, reason);
  }

  function connect(): void {
    if (closed) return;
    retryTimer = null;
    handshakeTimer = clearTimer(handshakeTimer);
    if (socket) {
      const previous = socket;
      previous.onmessage = null;
      previous.onclose = null;
      previous.onerror = null;
      if (previous.readyState !== CONNECTING) previous.onopen = null;
      closeSocket(previous);
    }
    setStatus('connecting');

    const ws = new WebSocket(url, protocols);
    socket = ws;
    if (handshakeTimeout > 0) {
      handshakeTimer = setTimeout(() => abandonHandshake(ws), handshakeTimeout);
    }

    (ws as { onopen: ((event: Event) => void) | null }).onopen = (event: Event) => {
      handshakeTimer = clearTimer(handshakeTimer);
      const recovered = retries > 0;
      retries = 0;
      everOpened = true;
      setStatus('open');
      startPing();
      armSilence();
      flushOutbox(ws);
      if (settleOpen) {
        const resolve = settleOpen;
        settleOpen = null;
        failOpen = null;
        resolve();
      }
      onOpen?.(event);
      if (recovered) onReconnected?.();
    };

    ws.onmessage = (event) => {
      armSilence();
      const raw = typeof event.data === 'string' ? event.data : '';
      const heartbeat = respondToPing && isServerPingFrame(raw);
      const decoded = decodeFrame<T>(raw, 'createWebSocket', {
        parser,
        onParseError,
        schema,
        onValidationError: heartbeat ? () => undefined : onValidationError,
      });
      const owesPong = heartbeat || (respondToPing && decoded.delivered && isServerPing(decoded.data));
      if (owesPong && ws.readyState === OPEN) ws.send(pongPayload);
      if (decoded.delivered) onMessage?.({ data: decoded.data, raw: event });
    };

    ws.onerror = (event) => {
      onError?.(event);
    };

    ws.onclose = (event) => {
      handshakeTimer = clearTimer(handshakeTimer);
      clearPing();
      silenceTimer = clearTimer(silenceTimer);
      onClose?.(event);
      socket = null;
      setStatus('closed');
      if (closed) return;
      const code = event.code ?? 1006;
      if (isRejectionCloseCode(code)) {
        lose('rejected');
        return;
      }
      if (shouldRetryClose(code, (event as { wasClean?: boolean }).wasClean)) {
        scheduleReconnect();
        return;
      }
      if (!everOpened) lose('rejected');
    };
  }

  function send(payload: WebSocketPayload): boolean {
    if (socket?.readyState === OPEN) {
      socket.send(payload);
      return true;
    }
    if (!queueWhileClosed || closed) return false;
    if (outbox.length >= maxQueuedMessages) outbox.shift();
    outbox.push({ payload, owner: currentOwner() });
    return true;
  }

  function close(code?: number, reason?: string): void {
    closed = true;
    retryTimer = clearTimer(retryTimer);
    clearPing();
    handshakeTimer = clearTimer(handshakeTimer);
    silenceTimer = clearTimer(silenceTimer);
    unwatchNetwork();
    retries = 0;
    outbox.length = 0;
    if (failOpen) {
      const reject = failOpen;
      failOpen = null;
      settleOpen = null;
      reject(new WebSocketOpenError('websocket_closed'));
    }
    if (socket) {
      setStatus('closing');
      closeSocket(socket, code, reason);
      socket = null;
    }
    setStatus('closed');
  }

  function reconnect(): void {
    retryTimer = clearTimer(retryTimer);
    waitingForNetwork = false;
    retries = 0;
    closed = false;
    watchNetwork();
    connect();
  }

  function setSilenceTimeout(ms: number): void {
    silenceWindow = Number.isFinite(ms) && ms > 0 ? ms : 0;
    if (socket?.readyState === OPEN) armSilence();
    else silenceTimer = clearTimer(silenceTimer);
  }

  watchNetwork();
  connect();

  return {
    send,
    close,
    reconnect,
    setSilenceTimeout,
    opened,
    get status() {
      return status;
    },
  };
}
