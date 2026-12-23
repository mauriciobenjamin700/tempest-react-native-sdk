# WebSocket (`/ws`)

WebSocket is the **bidirectional** channel: the server pushes events and the app sends
messages over the same connection. Use it for chat, presence, collaboration, call
signalling ([WebRTC](webrtc.md)) and games. If the app only receives, [SSE](sse.md) is
simpler.

```tsx
import { createWebSocket, useWebSocket } from 'tempest-react-native-sdk/ws';
```

## Installation

```bash
npx expo install expo-network
```

The socket itself is React Native's global `WebSocket`, available on every platform.
`expo-network` tells whether the device is offline so reconnects pause until the
network is back (`waitForOnline`). Works in **Expo Go**.

!!! info "`expo-network` is optional"
    `/ws` does not import `expo-network` at module top level: it is only loaded when
    `waitForOnline` is on (the default), on Android/iOS. With `waitForOnline: false`, or on
    web only, the package is not needed. Without it and with `waitForOnline` on, the device
    counts as always online (reconnects follow the backoff alone) and a development build
    warns once with `console.warn`.

!!! info "Difference from web"
    - On web, offline comes from `navigator.onLine`, which does not exist on
      Android/iOS. There the SDK reads `expo-network`; on web (react-native-web) it
      keeps using the browser APIs.
    - Payloads are `string | ArrayBuffer | ArrayBufferView | Blob`
      (`WebSocketPayload`), what React Native's socket accepts.
    - Events are React Native's (`WebSocketMessageEvent`, `WebSocketCloseEvent`).
    - React Native sometimes reports `wasClean` as `undefined`; the SDK treats that
      as an unclean close and reconnects.

## When to use

- Chat and presence ("so-and-so is typing").
- Signalling for audio/video calls (WebRTC offer/answer/ICE, see [WebRTC](webrtc.md)).
- Any flow where the app also talks to the server in real time.

## Imperative API: `createWebSocket`

Opens the connection right away and returns a controller that survives a bad network:

```tsx
import { createWebSocket, type WebSocketController } from 'tempest-react-native-sdk/ws';

interface ChatEvent {
  type: 'message' | 'typing';
  roomId: string;
  text?: string;
}

export async function connectChat(
  token: string,
  onEvent: (event: ChatEvent) => void
): Promise<WebSocketController> {
  const socket = createWebSocket<ChatEvent>(`wss://api.example.com/ws/chat?token=${token}`, {
    silenceTimeout: 75_000,
    queueWhileClosed: true,
    onMessage: ({ data }) => onEvent(data),
    onReconnecting: (attempt, total) => console.log(`attempt ${attempt}/${total}`),
    onReconnected: () => socket.send(JSON.stringify({ type: 'resync' })),
    onLost: (reason) => console.warn(reason === 'rejected' ? 'Access denied' : 'Offline'),
  });
  await socket.opened;
  return socket;
}
```

The controller (`WebSocketController`):

| Member | Type | Description |
| --- | --- | --- |
| `send(payload)` | `(payload: WebSocketPayload) => boolean` | Sends over the current connection. Returns `false` when it is not open (and nothing was queued). |
| `close(code?, reason?)` | `(code?: number, reason?: string) => void` | Closes and stops reconnecting. Drops the queue. |
| `reconnect()` | `() => void` | Reconnects now, resetting the retry counter. |
| `setSilenceTimeout(ms)` | `(ms: number) => void` | Changes the silence watchdog at runtime; `0` disables it. |
| `opened` | `Promise<void>` | Resolves on the first open; rejects with `WebSocketOpenError` when the connection is lost (or closed) before ever opening. |
| `status` | `WebSocketStatus` | Current status (read-only). |

When it never opens, `opened` rejects with `WebSocketOpenError`, an `Error` whose `code`
(equal to its `message`) gives the reason: `'websocket_closed'` (`close()` before opening),
`'websocket_rejected'` (a `4400`–`4499` code) or `'websocket_exhausted'` (retries spent):

```tsx
import { createWebSocket, WebSocketOpenError } from 'tempest-react-native-sdk/ws';

export async function connect(url: string): Promise<boolean> {
  const socket = createWebSocket(url);
  try {
    await socket.opened;
    return true;
  } catch (error) {
    if (error instanceof WebSocketOpenError && error.code === 'websocket_rejected') {
      console.warn('Access denied');
    }
    return false;
  }
}
```

### Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `protocols` | `string \| string[]` | — | Subprotocols passed to the constructor. |
| `maxRetries` | `number` | `10` | Max reconnects. `0` disables. |
| `initialBackoff` | `number` | `1000` | First wait (ms); doubles each attempt. |
| `maxBackoff` | `number` | `30000` | Wait ceiling (ms). |
| `jitter` | `number` | `0.3` | Random fraction (0 to 1) added to every wait. |
| `handshakeTimeout` | `number` | `8000` | How long a handshake may stay `CONNECTING` before it is abandoned (ms). `0` disables. |
| `silenceTimeout` | `number` | `0` | Silence tolerated on an open connection before it is treated as dead (ms). Use ~2.5× the server ping interval. |
| `waitForOnline` | `boolean` | `true` | Suspends retries while the device is offline. On Android/iOS it reads `expo-network`, loaded only when this is on. |
| `pingInterval` | `number` | `0` | Client ping interval (ms). Leave it off against `tempest-fastapi-sdk`, which pings by itself. |
| `pingPayload` | `WebSocketPayload` | `'{"type":"ping"}'` | Payload of each ping. |
| `respondToPing` | `boolean` | `true` | Answers a server `{"type":"ping"}` with `pongPayload`. |
| `pongPayload` | `WebSocketPayload` | `'{"type":"pong"}'` | Answer to the server ping. |
| `queueWhileClosed` | `boolean` | `false` | Keeps what is sent while closed and flushes it on the next open. |
| `maxQueuedMessages` | `number` | `100` | Queue cap; the oldest goes first. |
| `getPrincipal` | `() => string \| number \| null \| undefined` | — | Who is signed in now. A queued item is only sent while the same user is still signed in. |
| `parser` | `(raw: string) => T` | JSON with text fallback | Decodes each frame. |
| `onParseError` | `(error, raw) => void` | — | The frame was not JSON and there is no `parser`: dropped. |
| `schema` | `SchemaLike<T>` | — | Synchronous schema every frame must satisfy. |
| `onValidationError` | `(issues, raw) => void` | — | `schema` refused the frame. |
| `onOpen` | `(event) => void` | — | The connection opened. |
| `onMessage` | `(message: WebSocketMessage<T>) => void` | — | A frame was delivered (`{ data, raw }`). |
| `onClose` | `(event: WebSocketCloseEvent) => void` | — | The connection closed. |
| `onError` | `(event) => void` | — | The socket reported an error. |
| `onStatusChange` | `(status) => void` | — | The status changed. |
| `onReconnecting` | `(attempt, total) => void` | — | A retry was scheduled (`attempt` starts at 1). |
| `onReconnected` | `() => void` | — | Back up after at least one retry. Re-subscribe here. |
| `onLost` | `(reason: WebSocketLostReason) => void` | — | No more attempts: `"rejected"` or `"exhausted"`. |

### Failures that fire no event

On a bad mobile network, the socket sometimes **hangs** instead of failing: no
`onclose`, no `onerror`. Two guards cover that:

- `handshakeTimeout` (8 s by default): a handshake that never finishes is abandoned
  and retried.
- `silenceTimeout` (off by default): an open connection that receives no frame in that
  window is declared dead. Any inbound frame re-arms the clock.

### Reconnect or not: `isRejectionCloseCode` and `HEARTBEAT_CLOSE_CODE`

| Close | What happens |
| --- | --- |
| Unclean (`1006`, `wasClean` false or missing) | Reconnects. |
| Clean `1001`, `1011`, `1012`, `1013` | Reconnects (server temporarily unavailable). |
| `4408` (`HEARTBEAT_CLOSE_CODE`) | Reconnects: the `tempest-fastapi-sdk` heartbeat expired, a link failure. |
| `4400`–`4499` except `4408` | Stops with `onLost("rejected")`: the server refused the client (invalid room, unauthorized, forbidden, full). |
| Clean `1000` after opening | Closes without reconnecting. |
| Clean before opening | `onLost("rejected")`. |
| Retries exhausted | `onLost("exhausted")`. |

`isRejectionCloseCode(code)` is the same rule, exported for your UI:

```tsx
import { HEARTBEAT_CLOSE_CODE, isRejectionCloseCode } from 'tempest-react-native-sdk/ws';

export function describeClose(code: number): string {
  if (code === HEARTBEAT_CLOSE_CODE) return 'Unstable connection, reconnecting…';
  if (isRejectionCloseCode(code)) return 'The server refused the connection.';
  return 'Connection closed.';
}
```

!!! tip "Reconnecting is not an error"
    Between attempts the status is `"closed"`, not `"error"`. Show a quiet notice
    ("reconnecting…") from `onReconnecting` and keep the error screen for `onLost`.

### The queue and switching users

With `queueWhileClosed`, what is sent while the connection is down waits in a queue and
goes out on reopen. If the user signs out and someone else signs in before that, the
first user's message must **not** go out in the second user's session: pass
`getPrincipal` (a stable, non-secret id) and the SDK drops another user's items.

!!! warning
    `close()` drops the whole queue. An item that did not fit (`maxQueuedMessages`)
    disappears silently: the queue is for short bursts, not offline work. For that, see
    [Offline](offline.md).

## Hook: `useWebSocket`

Opens the socket while the component is mounted and `enabled`, and closes it on
unmount:

```tsx
import { useState } from 'react';
import { Button, FlatList, Text, View } from 'react-native';

import { useWebSocket } from 'tempest-react-native-sdk/ws';

interface ChatMessage {
  id: string;
  author: string;
  text: string;
}

export function ChatRoom({ roomId, userId }: { roomId: string; userId: string | null }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const { status, send } = useWebSocket<ChatMessage>(`wss://api.example.com/ws/rooms/${roomId}`, {
    enabled: userId !== null,
    queueWhileClosed: true,
    getPrincipal: () => userId,
    onMessage: ({ data }) => setMessages((current) => [...current, data]),
  });

  return (
    <View style={{ flex: 1 }}>
      <Text>{status === 'open' ? 'Online' : 'Reconnecting…'}</Text>
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <Text>{item.author}: {item.text}</Text>}
      />
      <Button title="Wave" onPress={() => send(JSON.stringify({ text: '👋' }))} />
    </View>
  );
}
```

Accepts every `createWebSocket` option (except `onStatusChange`), plus `enabled`
(default `true`). An empty `url` also keeps the hook idle.

Returns `{ status, lastMessage, send, reconnect, setSilenceTimeout }`.

!!! tip "What reopens the connection"
    Callbacks are read through a ref: an inline arrow does **not** reopen the socket.
    The connection-shaping options (`protocols`, `maxRetries`, `initialBackoff`,
    `maxBackoff`, `jitter`, `handshakeTimeout`, `silenceTimeout`, `waitForOnline`,
    `pingInterval`, `respondToPing`, `queueWhileClosed`, `maxQueuedMessages`) reopen it
    when they change. `schema` is read at open time: declare it outside the component.

!!! warning "`lastMessage` is a snapshot"
    Frames arriving in the same tick collapse into one `lastMessage`. To see each one
    (a chat, for example), accumulate in `onMessage`, as in the example.

## Validating the frame with `schema`

```tsx
import { z } from 'zod';

import { useWebSocket } from 'tempest-react-native-sdk/ws';

const presenceSchema = z.object({ userId: z.string(), online: z.boolean() });

export function usePresence(url: string) {
  return useWebSocket<z.infer<typeof presenceSchema>>(url, {
    schema: presenceSchema,
    onValidationError: (issues) => console.warn('invalid frame', issues),
  });
}
```

The server ping (`{"type":"ping"}`) is answered even when `schema` refuses it, and in
that case it does not reach `onValidationError`.

## Status

`WebSocketStatus` is `'idle' | 'connecting' | 'open' | 'closing' | 'closed' | 'error'`.
`"closed"` shows between attempts; `"error"` only after `onLost`.

## Recap

- `createWebSocket(url, options)` returns `{ send, close, reconnect, setSilenceTimeout, opened, status }`.
- `useWebSocket` does the same tied to the component; inline callbacks do not reopen.
- Backoff with jitter, `handshakeTimeout` and `silenceTimeout` cover the mobile network
  that hangs without warning; `waitForOnline` waits for the network (via
  `expo-network`).
- Codes `4400`–`4499` (except `4408`) stop with `onLost("rejected")`.
- `queueWhileClosed` + `getPrincipal` keep messages from leaking between users.
- Only receiving? [SSE](sse.md). Making a video call? [WebRTC](webrtc.md).
