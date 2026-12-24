/**
 * Why `WebSocketController.opened` rejected, also the error's `message`
 * (the same strings the web SDK rejects with):
 *
 * - `websocket_closed`: `close()` was called before the first open.
 * - `websocket_rejected`: the server refused the peer with a 4400 to 4499
 *   close code (minus 4408) before the first open.
 * - `websocket_exhausted`: the retry budget ran out before the first open.
 */
export type WebSocketOpenErrorCode = 'websocket_closed' | 'websocket_rejected' | 'websocket_exhausted';

/**
 * Error `WebSocketController.opened` rejects with when the socket never
 * opened. It is an `Error` whose `message` is the `code`, so code that
 * matched on `error.message === 'websocket_closed'` keeps working; branch on
 * `code` instead.
 *
 * `name` is a literal string: minifiers rename classes.
 */
export class WebSocketOpenError extends Error {
  /** Machine-readable reason; same value as `message`. */
  readonly code: WebSocketOpenErrorCode;

  constructor(code: WebSocketOpenErrorCode, options?: ErrorOptions) {
    super(code, options);
    this.name = 'WebSocketOpenError';
    this.code = code;
  }
}
