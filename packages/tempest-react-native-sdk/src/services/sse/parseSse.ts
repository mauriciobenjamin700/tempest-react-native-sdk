/** One event dispatched by the SSE line protocol. */
export interface ParsedSseEvent {
  /** Event name, `"message"` when the server sent no `event:` field. */
  event: string;
  /** The `data:` lines joined with `\n`. */
  data: string;
  /** The last event id seen on the stream, `""` when none. */
  lastEventId: string;
}

/** Incremental parser returned by {@link createSseParser}. */
export interface SseParser {
  /** Feed the next decoded text chunk; complete events are dispatched synchronously. */
  push: (chunk: string) => void;
  /**
   * The last committed event id, for the `Last-Event-ID` header of a
   * reconnect: an `id:` line only counts once the blank line that ends its
   * event has arrived.
   */
  readonly lastEventId: string;
}

/**
 * Incremental parser for the `text/event-stream` format (WHATWG HTML,
 * "Server-sent events", event stream interpretation).
 *
 * Chunks may split a line anywhere, including between `\r` and `\n`, so a
 * trailing `\r` is held until the next chunk decides it. Comment lines (`:`)
 * are ignored, which is how servers send keep-alives. `retry:` is parsed by
 * the spec but ignored here: reconnect timing is owned by the stream's own
 * backoff, as in the web SDK. An event with no `data:` line is not dispatched.
 *
 * An `id:` line fills a pending buffer that is committed as `lastEventId` on
 * the blank line ending the event, dispatched or not (an id-only block still
 * moves the reconnect point). An event cut off before its blank line —
 * connection dropped mid-event — never advances `lastEventId`, so the server
 * resends it after the reconnect instead of skipping it.
 *
 * @param dispatch - Called once per complete event.
 * @param initialLastEventId - Id carried over from a previous connection.
 * @returns The parser.
 */
export function createSseParser(
  dispatch: (event: ParsedSseEvent) => void,
  initialLastEventId = ''
): SseParser {
  let buffer = '';
  let first = true;
  let data: string[] = [];
  let eventName = '';
  let lastEventId = initialLastEventId;
  let idBuffer = initialLastEventId;

  function processLine(line: string): void {
    if (line === '') {
      lastEventId = idBuffer;
      if (data.length > 0) {
        dispatch({ event: eventName || 'message', data: data.join('\n'), lastEventId });
      }
      data = [];
      eventName = '';
      return;
    }
    if (line.startsWith(':')) return;
    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? '' : line.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'data') data.push(value);
    else if (field === 'event') eventName = value;
    else if (field === 'id' && !value.includes('\0')) idBuffer = value;
  }

  function push(chunk: string): void {
    buffer += chunk;
    if (first && buffer.length > 0) {
      if (buffer.charCodeAt(0) === 0xfeff) buffer = buffer.slice(1);
      first = false;
    }
    let start = 0;
    for (let index = 0; index < buffer.length; index += 1) {
      const char = buffer[index];
      if (char === '\n') {
        processLine(buffer.slice(start, index));
        start = index + 1;
      } else if (char === '\r') {
        if (index + 1 === buffer.length) break;
        processLine(buffer.slice(start, index));
        if (buffer[index + 1] === '\n') index += 1;
        start = index + 1;
      }
    }
    buffer = buffer.slice(start);
  }

  return {
    push,
    get lastEventId() {
      return lastEventId;
    },
  };
}
