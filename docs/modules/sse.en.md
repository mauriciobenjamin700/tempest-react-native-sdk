# Server-Sent Events (`/sse`)

Server-Sent Events is the simplest channel for the server to **push** events to the
app: a single HTTP response that never ends, one event per text block. Use it for
notifications, job progress, order status, live counters... anything that only flows
from server to client. If the app also needs to **send** messages over the same
channel, use [WebSocket](websocket.md).

```tsx
import { createEventStream, createTicketEventStream } from 'tempest-react-native-sdk/sse';
import { useEventStream, useTicketEventStream } from 'tempest-react-native-sdk/hooks';
```

The `/sse` subpath ships the imperative functions; the React hooks (`useEventStream`
and `useTicketEventStream`) live in `/hooks`, as in the web SDK.

## Installation

The only peer is `expo` itself, which every Expo app already has: the stream is read
with the `fetch` from `expo/fetch`.

```bash
npx expo install expo
```

Works in **Expo Go**, no development build needed.

!!! info "Difference from web"
    React Native has no `EventSource`. The SDK reads the stream from a `fetch` with a
    streaming body (`expo/fetch`, which exposes `response.body` as a `ReadableStream`
    on Android, iOS and web) and parses it with the `text/event-stream` rules. It
    behaves like `EventSource`: sends `Accept: text/event-stream`, sends
    `Last-Event-ID` on reconnect and treats the end of the body as a drop. It can also
    send **headers** (`Authorization`), which the browser `EventSource` cannot.

## When to use

- Real-time notifications while the screen is open.
- Progress of a backend job (upload, report, import).
- Any server → app flow where the app does not answer on the same channel.

!!! warning "Foreground only"
    When the OS suspends the app in the background, the connection drops. The stream
    reconnects on its own when the app comes back, but delivers nothing while
    suspended. To reach the user with the app closed, use [push](push.md).

## Imperative API: `createEventStream`

Opens the stream right away and returns a controller. Use it outside React (in a
store, a service) or inside a `useEffect`:

```tsx
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { createEventStream, type EventStreamStatus } from 'tempest-react-native-sdk/sse';

interface Notification {
  id: string;
  message: string;
}

const API_URL = 'https://api.example.com';

export function NotificationsBadge({ token }: { token: string }) {
  const [count, setCount] = useState(0);
  const [status, setStatus] = useState<EventStreamStatus>('idle');

  useEffect(() => {
    const stream = createEventStream<Notification>(`${API_URL}/notifications/stream`, {
      headers: { Authorization: `Bearer ${token}` },
      namedEvents: ['notification'],
      onStatusChange: setStatus,
      onMessage: () => setCount((current) => current + 1),
      onError: (error) => console.warn('SSE dropped', error.status ?? error.message),
    });
    return () => stream.close();
  }, [token]);

  return <Text>{status === 'open' ? `${count} new` : 'Connecting…'}</Text>;
}
```

The first argument is the full URL, **or a function** returning it (sync or
`Promise`). The function is called again before every connection, which is what
short-lived credentials need.

The controller (`EventStreamController`) has:

| Member | Type | Description |
| --- | --- | --- |
| `close()` | `() => void` | Closes the stream and stops reconnecting. |
| `reconnect()` | `() => void` | Reconnects now and resets the retry counter. |
| `status` | `EventStreamStatus` | Current status (read-only). |

### Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `headers` | `Record<string, string>` | — | Extra request headers. Native only. |
| `withCredentials` | `boolean` | `false` | Sends cookies (`credentials: "include"`). |
| `namedEvents` | `readonly string[]` | `[]` | Named events delivered besides `message`. |
| `heartbeatEvents` | `readonly string[]` | `["ping"]` | Events treated as heartbeat: they never reach `onMessage`. |
| `maxRetries` | `number` | `10` | Max reconnects. `0` disables reconnecting. |
| `initialBackoff` | `number` | `1000` | First wait (ms); doubles each attempt. |
| `maxBackoff` | `number` | `30000` | Wait ceiling (ms). |
| `parser` | `(raw: string) => T` | JSON with text fallback | Decodes `data:`. |
| `onParseError` | `(error, raw) => void` | — | The frame was not JSON and there is no `parser`: the frame is dropped. |
| `schema` | `SchemaLike<T>` | — | Schema (Standard Schema or `.safeParse`, e.g. zod) every frame must satisfy. |
| `onValidationError` | `(issues, raw) => void` | — | `schema` refused the frame, which was dropped. |
| `onUrlError` | `(error) => void` | — | The URL function threw or rejected; no connection was attempted. |
| `shouldRetryUrl` | `(error) => boolean` | always `true` | Whether a URL-function failure is worth another attempt. |
| `sessionKey` | `() => SessionKey` | — | Reads the current session. A frame arriving after it changed is dropped and the stream reconnects. |
| `onOpen` | `() => void` | — | 2xx answer received. |
| `onMessage` | `(message: EventStreamMessage<T>) => void` | — | A frame was delivered. |
| `onError` | `(error: EventStreamError) => void` | — | The connection failed or ended; it reconnects while retries remain. |
| `onStatusChange` | `(status) => void` | — | The status changed. |

Each message (`EventStreamMessage<T>`) carries `event` (event name, `"message"` by
default), `data` (the decoded payload), `id` (the server `id:`, when present) and `raw`
(`{ type, data, lastEventId }`, the original text).

### Reconnect and heartbeat

- Every failure (network, non-2xx status, server closing the body) calls `onError`,
  sets the status to `"closed"` and schedules a retry with exponential backoff: 1 s,
  2 s, 4 s... up to `maxBackoff`.
- A successful open resets the counter.
- Out of `maxRetries`: the status goes to `"error"` and the stream stops. Call
  `reconnect()` to start over.
- Events listed in `heartbeatEvents` (`ping` by default) keep the connection alive
  without reaching `onMessage`.

!!! info "`EventStreamError`"
    `onError` receives a plain `Error` with an optional `status`: set when the server
    answered a non-2xx status (`error.status === 401`), absent when the request failed
    or the body ended (`message === "event_stream_ended"`). There is no class to
    `instanceof`: read `error.status`.

## Hook: `useEventStream`

The React form of `createEventStream`. Opens the stream on mount, closes it on unmount
and exposes status and the last message as state:

```tsx
import { Pressable, Text, View } from 'react-native';

import { useEventStream } from 'tempest-react-native-sdk/hooks';

interface OrderUpdate {
  orderId: string;
  status: 'paid' | 'shipped' | 'delivered';
}

const API_URL = 'https://api.example.com';

export function OrderTracker({ userId, token }: { userId: string | null; token: string }) {
  const { status, lastMessage, reconnect } = useEventStream<OrderUpdate>(
    `${API_URL}/orders/stream`,
    {
      enabled: userId !== null,
      sessionKey: userId,
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  return (
    <View>
      <Text>Connection: {status}</Text>
      {lastMessage ? <Text>Order {lastMessage.data.orderId}: {lastMessage.data.status}</Text> : null}
      {status === 'error' ? (
        <Pressable accessibilityRole="button" onPress={reconnect}>
          <Text>Reconnect</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
```

Accepts every `createEventStream` option (except `onStatusChange`), plus:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | With `false`, the stream does not open and the status stays `"idle"`. |
| `sessionKey` | `SessionKey` | — | A **value** (not a function) identifying the session. When it changes, the stream closes, `lastMessage` goes back to `null` and the stream reopens. |

Returns `{ status, lastMessage, reconnect }`; `status` is `'idle' | 'connecting' | 'open' |
'closed' | 'error'`.

!!! tip "What reopens the stream"
    A **string** URL reopens the stream when it changes. A **function** URL does not
    (an inline arrow is new every render): the latest one is called on the next
    connection. `headers` and the other options are read when the stream opens;
    changing only the token does not reconnect. If the token changes, pass it through a
    function URL or call `reconnect()`.

## Ticket authentication: `createTicketEventStream` and `useTicketEventStream`

The `tempest-fastapi-sdk` SSE router authenticates the stream with a **ticket**: a
normal authenticated call asks for a short-lived JWT, and only that goes in the stream
URL.

| Backend route | What it does |
| --- | --- |
| `POST <prefix>/ticket` | Authenticated. Answers `{ "ticket": "<jwt>", "expires_in": 60 }`. |
| `GET <prefix>/stream?ticket=<jwt>` | Opens the stream. |

The helper makes both calls and **requests a fresh ticket on every reconnect** (the
ticket is only valid to open the stream; reconnecting with an expired one would be a
`401`):

```tsx
import { Text, View } from 'react-native';

import { useTicketEventStream } from 'tempest-react-native-sdk/hooks';
import { createApiClient } from 'tempest-react-native-sdk/http';

let accessToken: string | null = null;

const api = createApiClient({
  baseURL: 'https://api.example.com',
  getToken: () => accessToken,
});

interface Alert {
  id: string;
  message: string;
}

export function LiveAlerts({ userId }: { userId: string | null }) {
  const { status, lastMessage } = useTicketEventStream<Alert>({
    client: api,
    enabled: userId !== null,
    sessionKey: userId,
    onUrlError: (error) => console.warn('ticket refused', error),
  });

  return (
    <View>
      <Text>Alerts: {status}</Text>
      {lastMessage ? <Text>{lastMessage.data.message}</Text> : null}
    </View>
  );
}
```

Extra options (on top of every stream option):

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `client` | `TicketEventStreamClient` | required | Authenticated client: needs `post(path)`; `url(path, params)` is optional. The `createApiClient` from `/http` fits. |
| `baseURL` | `string` | — | Used to build the stream URL when `client` has no `url()`. |
| `prefix` | `string` | `"/sse"` | Router prefix, relative to the client's base URL. |
| `ticketParam` | `string` | `"ticket"` | Query param name of the ticket. |
| `shouldRetryUrl` | `(error) => boolean` | `isRetriableTicketError` | Whether a failed ticket request deserves another attempt. |

The imperative version takes the same options:

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { createTicketEventStream } from 'tempest-react-native-sdk/sse';

const api = createApiClient({ baseURL: 'https://api.example.com' });

export function startAlertStream(userId: () => string | null) {
  return createTicketEventStream<{ message: string }>({
    client: api,
    prefix: '/sse',
    sessionKey: userId,
    onMessage: ({ data }) => console.log(data.message),
  });
}
```

### When the ticket is refused: `isRetriableTicketError`

`isRetriableTicketError(error)` returns `true` for a network failure, a timeout,
`408`, `425`, `429` and `5xx`, and `false` for `401`/`403` and the rest: a session
refusal does not get better with backoff. In that case the stream stops at `"error"`
and `onUrlError` is called. Pass your own `shouldRetryUrl` for another policy.

"Network failure" includes the raw `fetch` `TypeError` (`Network request failed`) that
`createApiClient` rethrows when the phone has no signal: the stream goes to `"closed"` and
asks for a fresh ticket on the next backoff instead of stopping. A `createApiClient`
timeout (a `TempestApiError` with `status: 0`) reconnects too. Either way `onUrlError` is
called on every failure, including the ones that reconnect.

!!! info "Difference from web"
    On web the stream follows the session of a `createTempestAuth` client on its own.
    On native that automatic binding does not exist: pass `sessionKey` (`auth.sessionKey`
    from `createTempestAuth`, or the signed-in user id) to every stream that carries one user's data, so an account switch drops
    the frames of the previous session.

!!! warning "A response without `ticket` stops the stream"
    If `POST <prefix>/ticket` answers without a string `ticket` field (or with an empty
    string), the URL function throws a `TypeError` named `TicketResponseError`. It goes
    through `onUrlError`, but `isRetriableTicketError` tells it apart from the network
    `TypeError` and returns `false`: it is a backend contract problem no backoff fixes,
    and the stream stops at `status: "error"`.

## Non-JSON frames and validation with `schema`

By default `data` is decoded as JSON; when it is not valid JSON, the raw text is
delivered. With `onParseError`, an invalid frame is **dropped** and reported instead.
To validate the payload shape, pass a `schema` (zod, valibot, ArkType, anything with
Standard Schema or `.safeParse`). The schema must be synchronous:

```tsx
import { z } from 'zod';

import { useEventStream } from 'tempest-react-native-sdk/hooks';

const progressSchema = z.object({ jobId: z.string(), percent: z.number() });

export function useJobProgress(url: string) {
  return useEventStream<z.infer<typeof progressSchema>>(url, {
    schema: progressSchema,
    onValidationError: (issues, raw) => console.warn('frame refused', issues, raw),
  });
}
```

!!! tip
    Declare the schema **outside** the component: options are read when the stream
    opens.

## Status

`EventStreamStatus` is `'idle' | 'connecting' | 'open' | 'closed' | 'error'`, the same
values as the web SDK. `"closed"` shows between reconnect attempts and after
`close()`; `"error"` only when the retries ran out or the failure is not worth a retry.

## Recap

- `createEventStream(url, options)` opens the stream and returns `{ close, reconnect, status }`.
- `useEventStream` (from `/hooks`) does the same tied to the component lifecycle.
- Send `Authorization` straight in `headers`: native has no `EventSource` limitation.
- Against `tempest-fastapi-sdk`, use `createTicketEventStream`/`useTicketEventStream`,
  which request a fresh ticket per connection and reconnect when the ticket request fails
  on the network; `401`/`403` or a response without `ticket` stop at `"error"`.
- Pass `sessionKey` on streams carrying user data.
- Need to send messages too? Go with [WebSocket](websocket.md); with the app closed, with
  [push](push.md).
