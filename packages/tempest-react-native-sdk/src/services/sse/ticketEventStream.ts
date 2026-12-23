import { buildUrl } from '../../shared/utils/requestUrl';

import { createEventStream } from './createEventStream';
import type { CreateEventStreamOptions, EventStreamController } from './types';

/** Body of `POST <prefix>/ticket` on the `tempest-fastapi-sdk` SSE router. */
export interface SseTicketResponse {
  /** Signed stream ticket, presented as a query param when opening the stream. */
  ticket: string;
  /** Seconds the ticket is accepted for opening a stream. */
  expires_in: number;
}

/** The subset of an HTTP client the ticket flow needs. */
export interface TicketEventStreamClient {
  /** Authenticated POST, so the ticket request carries the session. */
  post: <R>(path: string) => Promise<R>;
  /** Absolute URL of `path` with `params`, when the client can build one (web SDK `ApiClient.url`). */
  url?: (path: string, params?: Record<string, string>) => string;
}

/**
 * Where the ticket comes from and how the stream URL is built.
 *
 * Platform divergence: the native `HttpClient` has no `url()` builder, so
 * `baseURL` is accepted to build the stream URL when the client lacks one.
 */
export interface TicketEventStreamSource {
  /**
   * Authenticated client the ticket is requested through: the `api` of
   * `createApiClient` (`/http`) or of `createTempestAuth` (`/auth`), or a
   * `createHttpClient` (`/utils`).
   */
  client: TicketEventStreamClient;
  /** Base URL used to build the stream URL when `client.url` is absent. */
  baseURL?: string;
  /** Router prefix, relative to the client's base URL. Default: `"/sse"`. */
  prefix?: string;
  /** Query param the stream reads the ticket from. Default: `"ticket"`. */
  ticketParam?: string;
}

/** Options of {@link createTicketEventStream}. */
export type CreateTicketEventStreamOptions<T> = TicketEventStreamSource &
  CreateEventStreamOptions<T>;

const RETRIABLE_STATUSES: ReadonlySet<number> = new Set([0, 408, 425, 429]);

/**
 * Raised when `POST <prefix>/ticket` answers without a usable `ticket`. Kept a
 * `TypeError` for compatibility, but told apart from the raw `TypeError`
 * `fetch` throws on a network failure: a malformed answer is a backend
 * contract problem no backoff fixes.
 */
class TicketResponseError extends TypeError {
  override name = 'TicketResponseError';
}

/**
 * Whether a failure to obtain a ticket is worth another attempt: a network
 * failure, a timeout, `408`, `425`, `429` or a `5xx`. A `401` or `403` is a
 * session decision no backoff fixes.
 *
 * Reads `status` (set by `TempestApiError` from `createApiClient` and by the
 * `HttpError` of `createHttpClient`) plus the `HttpError` flags
 * `isNetworkError`/`isTimeoutError`. A raw `TypeError` also counts as a
 * network failure: `createApiClient` rethrows the original `fetch` error
 * (`TypeError: Network request failed`), the same classification the
 * `createHttpClient` transport applies. A ticket response without
 * a `ticket` string is the exception and stops the stream.
 *
 * @param error - What the ticket request threw.
 * @returns Whether to schedule a reconnect.
 */
export function isRetriableTicketError(error: unknown): boolean {
  if (error instanceof TicketResponseError) return false;
  if (error instanceof TypeError) return true;
  if (typeof error !== 'object' || error === null) return false;
  const { status, isNetworkError, isTimeoutError } = error as {
    status?: unknown;
    isNetworkError?: unknown;
    isTimeoutError?: unknown;
  };
  if (isNetworkError === true || isTimeoutError === true) return true;
  return typeof status === 'number' && (RETRIABLE_STATUSES.has(status) || status >= 500);
}

/**
 * Build the URL function that requests a fresh ticket per connection and
 * points at the stream. A ticket is never reused: every reconnect follows a
 * failure, and the failure may have been the ticket itself.
 *
 * @param source - Client, base URL, router prefix and ticket param name.
 * @returns A function resolving the stream URL with a fresh ticket.
 * @throws TypeError When the ticket response has no `ticket` string.
 */
export function ticketStreamUrl(source: TicketEventStreamSource): () => Promise<string> {
  const { client, baseURL, prefix = '/sse', ticketParam = 'ticket' } = source;
  return async () => {
    const response = await client.post<SseTicketResponse>(`${prefix}/ticket`);
    if (typeof response?.ticket !== 'string' || response.ticket === '') {
      throw new TicketResponseError(
        `createTicketEventStream: POST ${prefix}/ticket returned no "ticket" string.`
      );
    }
    const params = { [ticketParam]: response.ticket };
    return client.url
      ? client.url(`${prefix}/stream`, params)
      : buildUrl(baseURL, `${prefix}/stream`, params);
  };
}

/**
 * Open the ticket-authenticated stream of the `tempest-fastapi-sdk` SSE
 * router: `POST <prefix>/ticket`, then `GET <prefix>/stream?ticket=...`, again
 * for every reconnect. A refusal no backoff fixes stops at `status: "error"`.
 *
 * Platform divergence: the web SDK follows the session of a
 * `createTempestAuth` client automatically; the native port binds only
 * through `sessionKey` — pass `auth.sessionKey` from the native
 * `createTempestAuth`, or any function returning the signed-in user's id.
 *
 * @param options - Ticket source plus every `createEventStream` option.
 * @returns The stream controller.
 *
 * @example
 * const stream = createTicketEventStream<Notification>({
 *   client: api,
 *   baseURL: API_URL,
 *   sessionKey: () => session.userId,
 *   onMessage: ({ data }) => addNotification(data),
 * });
 */
export function createTicketEventStream<T = unknown>(
  options: CreateTicketEventStreamOptions<T>
): EventStreamController {
  const {
    client,
    baseURL,
    prefix,
    ticketParam,
    shouldRetryUrl = isRetriableTicketError,
    ...rest
  } = options;
  return createEventStream<T>(ticketStreamUrl({ client, baseURL, prefix, ticketParam }), {
    ...rest,
    shouldRetryUrl,
  });
}
