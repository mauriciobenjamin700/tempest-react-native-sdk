import { useCallback, useEffect, useRef, useState } from 'react';

import { createEventStream } from '../../services/sse/createEventStream';
import {
  type CreateEventStreamOptions,
  type EventStreamMessage,
  type EventStreamStatus,
  type EventStreamUrl,
  type SessionKey,
} from '../../services/sse/types';
import { useLatestRef } from './useLatestRef';

/** Options of {@link useEventStream}: the stream options plus `enabled` and a `sessionKey` value. */
export interface UseEventStreamOptions<T>
  extends Omit<CreateEventStreamOptions<T>, 'onStatusChange' | 'sessionKey'> {
  /** When false, the stream is not opened. Default: true. */
  enabled?: boolean;
  /**
   * The session the stream belongs to (the signed-in user's id). A change
   * closes the stream, clears `lastMessage` and reopens it for the new session.
   */
  sessionKey?: SessionKey;
}

/** Return value of {@link useEventStream}. Same shape as the web SDK. */
export interface UseEventStreamResult<T> {
  /** Current connection status. */
  status: EventStreamStatus;
  /** Last message received (excluding heartbeats). */
  lastMessage: EventStreamMessage<T> | null;
  /** Force a reconnect. */
  reconnect: () => void;
}

/**
 * React hook around {@link createEventStream}; the stream closes on unmount.
 * Same API as the web SDK.
 *
 * A string `url` reopens the stream when it changes; a function `url` does
 * not (an inline arrow is new every render) and the latest one is called on
 * the next connection. `headers` and the other options are read when the
 * stream opens.
 *
 * @param url - SSE endpoint, or a function resolving it per connection.
 * @param options - Stream options plus `enabled` and `sessionKey`.
 * @returns Status, last message and `reconnect`.
 *
 * @example
 * const { status, lastMessage } = useEventStream<Notification>(`${API}/notifications/stream`, {
 *   enabled: !!user,
 *   sessionKey: user?.id ?? null,
 * });
 */
export function useEventStream<T = unknown>(
  url: EventStreamUrl,
  options: UseEventStreamOptions<T> = {}
): UseEventStreamResult<T> {
  const { enabled = true, sessionKey } = options;
  const [status, setStatus] = useState<EventStreamStatus>('idle');
  const [received, setReceived] = useState<{
    session: SessionKey;
    message: EventStreamMessage<T>;
  } | null>(null);
  const reconnectRef = useRef<(() => void) | null>(null);
  const optionsRef = useLatestRef(options);
  const urlRef = useLatestRef(url);
  const sessionKeyRef = useLatestRef(sessionKey);
  const fixedUrl = typeof url === 'string' ? url : null;
  const active = enabled && fixedUrl !== '';

  useEffect(() => {
    if (!active) return;
    const { enabled: _enabled, sessionKey: _session, onMessage: _onMessage, ...rest } =
      optionsRef.current;
    const session = sessionKeyRef.current;
    const target: EventStreamUrl =
      fixedUrl ??
      (() => {
        const latest = urlRef.current;
        return typeof latest === 'string' ? latest : latest();
      });
    const controller = createEventStream<T>(target, {
      ...rest,
      sessionKey: () => sessionKeyRef.current,
      onStatusChange: setStatus,
      onMessage: (message) => {
        setReceived({ session, message });
        optionsRef.current.onMessage?.(message);
      },
    });
    reconnectRef.current = controller.reconnect;
    return () => {
      controller.close();
      reconnectRef.current = null;
    };
  }, [fixedUrl, active, sessionKey, optionsRef, urlRef, sessionKeyRef]);

  const reconnect = useCallback(() => reconnectRef.current?.(), []);
  const lastMessage =
    received && Object.is(received.session, sessionKey) ? received.message : null;

  return { status: active ? status : 'idle', lastMessage, reconnect };
}
