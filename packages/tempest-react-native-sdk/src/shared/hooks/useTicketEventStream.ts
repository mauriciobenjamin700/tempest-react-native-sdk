import {
  isRetriableTicketError,
  ticketStreamUrl,
  type TicketEventStreamSource,
} from '../../services/sse/ticketEventStream';

import {
  useEventStream,
  type UseEventStreamOptions,
  type UseEventStreamResult,
} from './useEventStream';

/** Options of {@link useTicketEventStream}: ticket source plus every `useEventStream` option. */
export type UseTicketEventStreamOptions<T> = TicketEventStreamSource & UseEventStreamOptions<T>;

/**
 * React form of `createTicketEventStream`: a fresh ticket per connection,
 * lifecycle tied to the component like {@link useEventStream}.
 *
 * Changing `client`, `baseURL`, `prefix` or `ticketParam` does not drop an
 * open stream; the next connection uses them. Platform divergence: there is no
 * automatic binding to the native `createTempestAuth` (it exposes no session
 * key), so pass `sessionKey`
 * (the signed-in user's id) for a stream that carries one user's data.
 *
 * @param options - Ticket source plus every `useEventStream` option.
 * @returns Status, last message and `reconnect`.
 *
 * @example
 * const { status } = useTicketEventStream<Notification>({
 *   client: api,
 *   baseURL: API_URL,
 *   enabled: isAuthenticated,
 *   sessionKey: user?.id ?? null,
 *   onMessage: ({ data }) => addNotification(data),
 * });
 */
export function useTicketEventStream<T = unknown>(
  options: UseTicketEventStreamOptions<T>
): UseEventStreamResult<T> {
  const {
    client,
    baseURL,
    prefix,
    ticketParam,
    shouldRetryUrl = isRetriableTicketError,
    ...rest
  } = options;
  return useEventStream<T>(ticketStreamUrl({ client, baseURL, prefix, ticketParam }), {
    ...rest,
    shouldRetryUrl,
  });
}
