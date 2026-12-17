import { useCallback, useEffect, useRef, useState } from 'react';

import { createWebSocket } from '../../services/ws/createWebSocket';
import {
  type CreateWebSocketOptions,
  type WebSocketController,
  type WebSocketMessage,
  type WebSocketPayload,
  type WebSocketStatus,
} from '../../services/ws/types';
import { useLatestRef } from './useLatestRef';

/** Options of {@link useWebSocket}: every {@link CreateWebSocketOptions} plus `enabled`. */
export interface UseWebSocketOptions<T> extends Omit<CreateWebSocketOptions<T>, 'onStatusChange'> {
  /** When false, the socket is not opened. Default: true. */
  enabled?: boolean;
}

/** Return value of {@link useWebSocket}. Same shape as the web SDK. */
export interface UseWebSocketResult<T> {
  /** Current connection status. */
  status: WebSocketStatus;
  /** Last decoded frame. A snapshot: frames in the same tick collapse; use `onMessage` to see each. */
  lastMessage: WebSocketMessage<T> | null;
  /** Send a payload through the active connection. Returns false when not open (and not queued). */
  send: (payload: WebSocketPayload) => boolean;
  /** Force a reconnect, resetting the retry counter. */
  reconnect: () => void;
  /** Change the silence watchdog at runtime, in ms. `0` disables it. */
  setSilenceTimeout: (ms: number) => void;
}

/**
 * React hook around {@link createWebSocket}: opens the socket while mounted
 * and `enabled`, tears it down on unmount. Same API as the web SDK.
 *
 * Callbacks are read through a ref, so inline arrows never reopen the socket.
 * Connection-shaping options (`protocols`, `maxRetries`, `initialBackoff`,
 * `maxBackoff`, `jitter`, `handshakeTimeout`, `silenceTimeout`,
 * `waitForOnline`, `pingInterval`, `respondToPing`, `queueWhileClosed`,
 * `maxQueuedMessages`) reopen it when they change. `schema` is read at open
 * time, so declare it outside the component.
 *
 * @param url - Full ws:// or wss:// URL. An empty string keeps the hook idle.
 * @param options - Connection configuration and callbacks.
 * @returns Status, last frame, and the `send` / `reconnect` / `setSilenceTimeout` controls.
 *
 * @example
 * const { status, send } = useWebSocket<ChatEvent>(`${WS}/chat`, {
 *   onMessage: ({ data }) => append(data),
 * });
 */
export function useWebSocket<T = unknown>(
  url: string,
  options: UseWebSocketOptions<T> = {}
): UseWebSocketResult<T> {
  const {
    enabled = true,
    protocols,
    maxRetries,
    initialBackoff,
    maxBackoff,
    jitter,
    handshakeTimeout,
    silenceTimeout,
    waitForOnline,
    pingInterval,
    respondToPing,
    queueWhileClosed,
    maxQueuedMessages,
  } = options;
  const [status, setStatus] = useState<WebSocketStatus>('idle');
  const [lastMessage, setLastMessage] = useState<WebSocketMessage<T> | null>(null);
  const controllerRef = useRef<WebSocketController | null>(null);
  const optionsRef = useLatestRef(options);
  const protocolsKey = Array.isArray(protocols) ? protocols.join(',') : (protocols ?? '');

  useEffect(() => {
    if (!enabled || !url) return;
    const current = optionsRef.current;
    const controller = createWebSocket<T>(url, {
      protocols: current.protocols,
      maxRetries,
      initialBackoff,
      maxBackoff,
      jitter,
      handshakeTimeout,
      silenceTimeout,
      waitForOnline,
      pingInterval,
      pingPayload: current.pingPayload,
      respondToPing,
      pongPayload: current.pongPayload,
      queueWhileClosed,
      maxQueuedMessages,
      getPrincipal: current.getPrincipal ? () => optionsRef.current.getPrincipal?.() : undefined,
      parser: current.parser ? (raw) => optionsRef.current.parser?.(raw) as T : undefined,
      onParseError: current.onParseError
        ? (error, raw) => optionsRef.current.onParseError?.(error, raw)
        : undefined,
      schema: current.schema,
      onValidationError: current.onValidationError
        ? (issues, raw) => optionsRef.current.onValidationError?.(issues, raw)
        : undefined,
      onStatusChange: setStatus,
      onOpen: (event) => optionsRef.current.onOpen?.(event),
      onClose: (event) => optionsRef.current.onClose?.(event),
      onError: (event) => optionsRef.current.onError?.(event),
      onReconnecting: (attempt, total) => optionsRef.current.onReconnecting?.(attempt, total),
      onReconnected: () => optionsRef.current.onReconnected?.(),
      onLost: (reason) => optionsRef.current.onLost?.(reason),
      onMessage: (message) => {
        setLastMessage(message);
        optionsRef.current.onMessage?.(message);
      },
    });
    controllerRef.current = controller;
    return () => {
      controller.close();
      controllerRef.current = null;
    };
  }, [
    url,
    enabled,
    protocolsKey,
    maxRetries,
    initialBackoff,
    maxBackoff,
    jitter,
    handshakeTimeout,
    silenceTimeout,
    waitForOnline,
    pingInterval,
    respondToPing,
    queueWhileClosed,
    maxQueuedMessages,
    optionsRef,
  ]);

  const send = useCallback(
    (payload: WebSocketPayload): boolean => controllerRef.current?.send(payload) ?? false,
    []
  );
  const reconnect = useCallback((): void => {
    controllerRef.current?.reconnect();
  }, []);
  const setSilenceTimeout = useCallback((ms: number): void => {
    controllerRef.current?.setSilenceTimeout(ms);
  }, []);

  return { status: enabled && url ? status : 'idle', lastMessage, send, reconnect, setSilenceTimeout };
}
