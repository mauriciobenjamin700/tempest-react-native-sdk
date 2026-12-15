import { fetch } from 'expo/fetch';

import { decodeFrame } from '@/services/ws/jsonFrame';

import { createSseParser, type ParsedSseEvent } from './parseSse';
import type {
  CreateEventStreamOptions,
  EventStreamController,
  EventStreamError,
  EventStreamStatus,
  EventStreamUrl,
  SessionKey,
} from './types';

/**
 * Build an {@link EventStreamError}.
 *
 * @param message - Error message.
 * @param status - HTTP status, when the server answered.
 * @returns The error.
 */
function streamError(message: string, status?: number): EventStreamError {
  const error: EventStreamError = new Error(message);
  if (status !== undefined) error.status = status;
  return error;
}

/**
 * Open a Server-Sent Events stream with exponential-backoff reconnect. Same
 * options and controller as the web SDK `createEventStream`.
 *
 * React Native has no `EventSource`, so the stream is read from a streaming
 * `fetch` (`expo/fetch`, whose `response.body` is a `ReadableStream` on
 * Android, iOS and web since SDK 52) and parsed with the
 * `text/event-stream` rules. The same code runs on web, so behaviour does not
 * fork per platform. Like `EventSource`, it sends `Accept: text/event-stream`
 * and `Last-Event-ID` on reconnect, and treats the server ending the body as
 * a failure to reconnect from. The id sent is the last `id:` the parser saw,
 * including one from an event without `data:`, as the WHATWG spec requires.
 *
 * Fallback: when a runtime hands back a response without a readable `body`,
 * the whole body is read with `text()` once it ends and its events are
 * dispatched together; the reconnect that follows turns the stream into long
 * polling, which keeps working, only with latency.
 *
 * @param url - Full SSE endpoint URL, or a function returning it per connection.
 * @param options - Stream configuration and callbacks.
 * @returns A controller exposing `close`, `reconnect` and the current `status`.
 *
 * @example
 * const stream = createEventStream<Notification>(`${API}/notifications/stream`, {
 *   headers: { Authorization: `Bearer ${token}` },
 *   onMessage: ({ data }) => addNotification(data),
 * });
 */
export function createEventStream<T = unknown>(
  url: EventStreamUrl,
  options: CreateEventStreamOptions<T> = {}
): EventStreamController {
  const {
    withCredentials = false,
    headers,
    namedEvents = [],
    heartbeatEvents = ['ping'],
    maxRetries = 10,
    initialBackoff = 1000,
    maxBackoff = 30000,
    parser,
    onOpen,
    onMessage,
    onError,
    onParseError,
    schema,
    onValidationError,
    onUrlError,
    shouldRetryUrl = () => true,
    sessionKey,
    onStatusChange,
  } = options;

  let abort: AbortController | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let retries = 0;
  let status: EventStreamStatus = 'idle';
  let closed = false;
  let attempt = 0;
  let boundKey: SessionKey;
  let lastEventId = '';

  function setStatus(next: EventStreamStatus): void {
    if (status === next) return;
    status = next;
    onStatusChange?.(next);
  }

  function sessionChanged(): boolean {
    return sessionKey !== undefined && !Object.is(sessionKey(), boundKey);
  }

  function emit(current: number, parsed: ParsedSseEvent): void {
    if (current !== attempt || closed) return;
    lastEventId = parsed.lastEventId;
    if (heartbeatEvents.includes(parsed.event)) return;
    if (parsed.event !== 'message' && !namedEvents.includes(parsed.event)) return;
    if (sessionChanged()) {
      reconnect();
      return;
    }
    const decoded = decodeFrame<T>(parsed.data, 'createEventStream', {
      parser,
      onParseError,
      schema,
      onValidationError,
    });
    if (!decoded.delivered) return;
    onMessage?.({
      event: parsed.event,
      data: decoded.data,
      id: parsed.lastEventId || undefined,
      raw: { type: parsed.event, data: parsed.data, lastEventId: parsed.lastEventId },
    });
  }

  function scheduleReconnect(): void {
    if (closed) return;
    if (retries >= maxRetries) {
      setStatus('error');
      return;
    }
    const delay = Math.min(initialBackoff * 2 ** retries, maxBackoff);
    retries += 1;
    retryTimer = setTimeout(connect, delay);
  }

  function fail(current: number, error: EventStreamError): void {
    if (current !== attempt || closed) return;
    abort?.abort();
    abort = null;
    onError?.(error);
    setStatus('closed');
    scheduleReconnect();
  }

  function failUrl(error: unknown): void {
    onUrlError?.(error);
    if (!shouldRetryUrl(error)) {
      setStatus('error');
      return;
    }
    setStatus('closed');
    scheduleReconnect();
  }

  async function open(target: string, current: number): Promise<void> {
    const controller = new AbortController();
    abort = controller;
    const requestHeaders: Record<string, string> = {
      Accept: 'text/event-stream',
      'Cache-Control': 'no-cache',
      ...headers,
    };
    if (lastEventId) requestHeaders['Last-Event-ID'] = lastEventId;
    const response = await fetch(target, {
      headers: requestHeaders,
      credentials: withCredentials ? 'include' : 'same-origin',
      signal: controller.signal,
    });
    if (current !== attempt || closed) return;
    if (!response.ok) throw streamError(`event_stream_http_${response.status}`, response.status);
    retries = 0;
    setStatus('open');
    onOpen?.();
    const sse = createSseParser((parsed) => emit(current, parsed), lastEventId);
    const reader = response.body?.getReader?.();
    try {
      if (!reader) {
        sse.push(await response.text());
        sse.push('\n\n');
      } else {
        const decoder = new TextDecoder();
        for (;;) {
          const { done, value } = await reader.read();
          if (current !== attempt || closed) {
            reader.cancel().catch(() => undefined);
            return;
          }
          if (done) break;
          sse.push(decoder.decode(value, { stream: true }));
        }
      }
    } finally {
      if (current === attempt) lastEventId = sse.lastEventId;
    }
    throw streamError('event_stream_ended');
  }

  function start(target: string, current: number): void {
    open(target, current).catch((error: unknown) =>
      fail(
        current,
        error instanceof Error ? (error as EventStreamError) : streamError(String(error))
      )
    );
  }

  function connect(): void {
    if (closed) return;
    retryTimer = null;
    abort?.abort();
    abort = null;
    setStatus('connecting');
    attempt += 1;
    boundKey = sessionKey?.();
    const current = attempt;
    if (typeof url === 'string') {
      start(url, current);
      return;
    }
    Promise.resolve()
      .then(() => (closed || current !== attempt ? null : url()))
      .then(
        (resolved) => {
          if (resolved === null || closed || current !== attempt) return;
          if (sessionChanged()) {
            connect();
            return;
          }
          start(resolved, current);
        },
        (error: unknown) => {
          if (!closed && current === attempt) failUrl(error);
        }
      );
  }

  function close(): void {
    closed = true;
    attempt += 1;
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = null;
    retries = 0;
    abort?.abort();
    abort = null;
    setStatus('closed');
  }

  function reconnect(): void {
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = null;
    retries = 0;
    closed = false;
    connect();
  }

  connect();

  return {
    close,
    reconnect,
    get status() {
      return status;
    },
  };
}
