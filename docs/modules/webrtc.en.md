# WebRTC (`/webrtc`)

Audio and video calls between devices with no media server in the middle: each
participant opens a direct connection to every other one (a *mesh* topology). The
`/webrtc` subpath ships the whole room (`createPeerMesh`), data channels, camera and
microphone capture, the component that draws video (`MediaStreamView`), link
measurement and Opus/bitrate tuning.

```tsx
import {
  createPeerMesh,
  MediaStreamView,
  useLinkStats,
  useUserMedia,
} from 'tempest-react-native-sdk/webrtc';
```

**Signalling is yours.** The mesh produces and accepts three messages (`offer`,
`answer`, `ice`) and knows nothing about rooms, identity or delivery. The natural
transport is a [WebSocket](websocket.md).

## Installation: optional peer + development build

The WebRTC engine comes from `react-native-webrtc`, which has native code:

```bash
npx expo install react-native-webrtc @config-plugins/react-native-webrtc
```

Add the config plugin to `app.json` (the iOS permission strings are its options):

```json
{
  "expo": {
    "plugins": [
      [
        "@config-plugins/react-native-webrtc",
        {
          "cameraPermission": "We use the camera for video calls.",
          "microphonePermission": "We use the microphone for calls."
        }
      ]
    ]
  }
}
```

Then make a **development build**: `npx expo run:android`, `npx expo run:ios` or
`npx eas-cli@latest build --profile development`.

!!! warning "Does not work in Expo Go"
    Expo Go only ships the native modules bundled with it, and `react-native-webrtc`
    is not one of them. In Expo Go, capturing media or opening a connection throws
    `WebRtcUnavailableError`.

The package is loaded **on demand**, never by a static import. So:

- Without the package the subpath still bundles, and the pure functions (`tuneOpus`,
  `setTunedLocalDescription`, `setSenderBitrate`, `createLinkStatsSampler`,
  `scaleForRoom`, `resolveDegradation`, `stopMediaStream`) work.
- What touches native code (`getUserMedia`, `enumerateMediaDevices`, the first
  `addPeer` or the first inbound offer, `MediaStreamView` without `fallback` and with a
  stream) throws
  `WebRtcUnavailableError`.
- A failed load is not cached: install, rebuild and reload the bundle.

The constants `WEBRTC_PACKAGE` (`"react-native-webrtc"`) and `WEBRTC_CONFIG_PLUGIN`
(`"@config-plugins/react-native-webrtc"`) carry those names for setup messages.

## First things first: `isWebRtcAvailable`

Hide the call button where calls will not work, instead of showing an error:

```tsx
import { Button, Text } from 'react-native';

import { isWebRtcAvailable, WEBRTC_PACKAGE } from 'tempest-react-native-sdk/webrtc';

export function CallButton({ onCall }: { onCall: () => void }) {
  if (!isWebRtcAvailable()) {
    return <Text>Calls need {WEBRTC_PACKAGE} in a development build.</Text>;
  }
  return <Button title="Call" onPress={onCall} />;
}
```

### `WebRtcUnavailableError`

Thrown when the package is not installed or its native module is not in the binary.
The message spells out the fix and the original failure is kept in `cause`:

```tsx
import { getUserMedia, WebRtcUnavailableError } from 'tempest-react-native-sdk/webrtc';

export async function openMicrophone() {
  try {
    return await getUserMedia({ audio: true });
  } catch (error) {
    if (error instanceof WebRtcUnavailableError) {
      console.warn('No WebRTC in this build:', error.message);
      return null;
    }
    throw error;
  }
}
```

## Camera and microphone capture

### `useUserMedia`

Opens the camera and/or microphone and exposes status, a classified error and the
stream. By default it asks for the front camera + microphone:

```tsx
import { Button, Text, View } from 'react-native';

import { MediaStreamView, useUserMedia } from 'tempest-react-native-sdk/webrtc';

export function SelfPreview() {
  const { status, error, stream, retry } = useUserMedia({
    constraints: { audio: true, video: { facingMode: 'user', width: 640, height: 480 } },
    messages: { 'permission-denied': 'Allow camera access in the settings.' },
  });

  if (status === 'error' && error) {
    return (
      <View>
        <Text>{error.message}</Text>
        {error.kind !== 'unsupported' ? <Button title="Try again" onPress={retry} /> : null}
      </View>
    );
  }

  return <MediaStreamView stream={stream} mirror style={{ width: 160, height: 240 }} />;
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `constraints` | `WebRtcMediaConstraints` | `{ audio: true, video: { facingMode: 'user' } }` | What to capture. Read when the stream (re)starts: change it and call `retry()`. |
| `enabled` | `boolean` | `true` | With `false`, nothing is requested; flipping to `false` releases a live stream. |
| `messages` | `Partial<Record<MediaAccessErrorKind, string>>` | — | Replaces the (English) message per error kind. The `kind` is untouched. |

Returns `{ status, error, stream, retry }`. `status` is
`'idle' | 'loading' | 'ready' | 'error'`. The stream is stopped on unmount, on
`retry()` and when `enabled` turns `false`.

!!! info "Without the package the hook does not throw"
    Unlike `getUserMedia`, the hook reports `status: "error"` with
    `error.kind === "unsupported"` when `react-native-webrtc` is not in the binary.

!!! info "Difference from web"
    It is the counterpart of the web `useCameraStream`, but there is no `<video>` to
    take a `videoRef`: the hook returns the stream and you draw it with
    `MediaStreamView`.

### Functions: `getUserMedia`, `enumerateMediaDevices`, `stopMediaStream`, `classifyMediaError`

```tsx
import {
  classifyMediaError,
  enumerateMediaDevices,
  getUserMedia,
  stopMediaStream,
  type WebRtcMediaStreamLike,
} from 'tempest-react-native-sdk/webrtc';

export async function openBackCamera(): Promise<WebRtcMediaStreamLike | null> {
  const devices = await enumerateMediaDevices();
  const back = devices.find((device) => device.kind === 'videoinput' && device.facing === 'environment');
  try {
    return await getUserMedia({
      audio: false,
      video: back ? { deviceId: back.deviceId } : { facingMode: 'environment' },
    });
  } catch (error) {
    const { kind, message } = classifyMediaError(error, 'camera');
    console.warn(kind, message);
    return null;
  }
}

export function hangUp(stream: WebRtcMediaStreamLike | null) {
  stopMediaStream(stream);
}
```

| Function | What it does |
| --- | --- |
| `getUserMedia(constraints)` | Opens camera and/or microphone. `react-native-webrtc` asks for the OS permissions itself. Throws `WebRtcUnavailableError` or the library's `{ name, message }` error. |
| `enumerateMediaDevices()` | Lists cameras and microphones (`deviceId`, `groupId`, `kind`, `label`, `facing` on cameras). `[]` when there are none. |
| `stopMediaStream(stream)` | Stops every track and releases the hardware. Pure: accepts `null` and does not load native code. |
| `classifyMediaError(error, device?)` | Turns the failure into a `MediaAccessError` (`{ kind, message }`), the same shape as [`/audio`](audio.md). `device` is `'camera'` (default) or `'microphone'`. |

The possible `kind` values:

| `kind` | When |
| --- | --- |
| `permission-denied` | `NotAllowedError` or `SecurityError`: the user refused the permission. |
| `not-found` | `NotFoundError` or `OverconstrainedError`: no device matches. |
| `in-use` | `NotReadableError` or `AbortError`: another app holds the hardware. |
| `unsupported` | `WebRtcUnavailableError`: native module missing. |
| `unknown` | Anything else (the original message is kept). |

`"insecure"` (insecure context) exists in the type but never comes out of here: native
apps have no such rule.

`WebRtcMediaConstraints` takes `audio` and `video` as `true` or a
`WebRtcTrackConstraints` object with `width`, `height`, `frameRate`, `facingMode`
(`"user"`/`"environment"`), `deviceId` and `groupId` (number/string or
`{ exact, ideal, min, max }`).

## Screen capture (`getDisplayMedia` / `useScreenCapture`)

Mirrors `tempest-react-sdk`'s `useScreenCapture` on top of `react-native-webrtc`'s
`mediaDevices.getDisplayMedia`:

```tsx
import { Button, Text, View } from 'react-native';

import {
  MediaStreamView,
  useScreenCapture,
} from 'tempest-react-native-sdk/webrtc';

export function ShareScreenButton() {
  const screen = useScreenCapture({
    constraints: { android: { createConfigForDefaultDisplay: true } },
    onEnded: () => console.log('sharing stopped by the OS'),
    onCancelled: () => console.log('user dismissed the prompt'),
  });

  if (!screen.supported) {
    return <Text>Screen capture is unavailable in this build.</Text>;
  }

  return (
    <View style={{ flex: 1 }}>
      <Button
        title={screen.status === 'sharing' ? 'Stop' : 'Share screen'}
        onPress={screen.status === 'sharing' ? screen.stop : screen.start}
      />
      {screen.error ? <Text>{screen.error.message}</Text> : null}
      <MediaStreamView stream={screen.stream} objectFit="contain" style={{ flex: 1 }} />
    </View>
  );
}
```

| Symbol | What it does |
| --- | --- |
| `getDisplayMedia(constraints?)` | Calls `mediaDevices.getDisplayMedia`. Throws `WebRtcUnavailableError` without the package or `ScreenCaptureUnavailableError` when the runtime lacks `getDisplayMedia`. |
| `isScreenCaptureSupported()` | Returns `true` only when `react-native-webrtc` is loaded and exposes `mediaDevices.getDisplayMedia`. |
| `useScreenCapture(options?)` | Tracks `status` (`'idle' \| 'requesting' \| 'sharing' \| 'error'`), `stream`, `error`, `hasAudio`, `supported`, `start` and `stop`. Stops the stream on `stop()` and unmount; `NotAllowedError` invokes `onCancelled` instead of setting `error`. |
| `classifyMediaError(error, 'screen')` | Also classifies `ScreenCaptureUnavailableError` as `kind: 'unsupported'`. |

!!! warning "Native setup required"
    - **Android:** the binary needs a foreground service with
      `foregroundServiceType="mediaProjection"` (via a config plugin or
      `AndroidManifest.xml`). Without it, Android rejects projection at runtime.
    - **iOS:** requires a signed **Broadcast Upload Extension**.
      `isScreenCaptureSupported()` checks whether the JS method exists, but capture
      only succeeds once the native extension is configured.
    - **iOS PiP:** `react-native-webrtc@155.0.2`'s `RTCPIPView` relies on legacy
      `findNodeHandle` / `UIManager.dispatchViewManagerCommand` calls, so it is not
      re-exported from `/ios` yet pending validation on a real iOS build with
      React Native 0.88.

## `MediaStreamView`

Draws a local or remote stream with `react-native-webrtc`'s `RTCView`. It is the
counterpart of the web `<video srcObject>`.

```tsx
import { Text, View } from 'react-native';

import { MediaStreamView, type MeshPeer } from 'tempest-react-native-sdk/webrtc';

export function PeerTile({ peer }: { peer: MeshPeer }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <MediaStreamView
        stream={peer.streams.cam ?? null}
        objectFit="cover"
        style={{ flex: 1 }}
        fallback={<Text style={{ color: '#fff' }}>Video unavailable in this build</Text>}
      />
      <Text style={{ color: '#fff' }}>{peer.peerId} · {peer.connection}</Text>
    </View>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `stream` | `WebRtcMediaStreamLike \| null` | required | The stream; `null` draws nothing (or the `fallback`, when the package is missing) and does not even load `react-native-webrtc`. |
| `mirror` | `boolean` | `false` | Flips the picture (what a front-camera self view expects). |
| `objectFit` | `'contain' \| 'cover'` | `'cover'` | `cover` crops to fill; `contain` letterboxes. |
| `zOrder` | `number` | — | Stacking order when video surfaces overlap (Android), e.g. `1` for a self view over a remote one. |
| `fallback` | `ReactNode` | — | Drawn instead when `react-native-webrtc` is not in the binary. |
| `style` | `StyleProp<ViewStyle>` | — | Give it a size: the native surface has none of its own. |
| `testID` | `string` | — | Test id. |

!!! warning "Without `fallback`, it throws once there is a stream"
    With `stream={null}` and no `fallback`, the component draws nothing and does **not**
    load `react-native-webrtc`: the call screen opens in Expo Go before the call starts.
    When a stream arrives and the package is missing, it throws `WebRtcUnavailableError`,
    so an incomplete setup surfaces in development. Pass a `fallback` if the screen also
    runs in Expo Go with the call in progress.

!!! tip "Accessibility"
    Video has no text: put the participant's name and state (muted, camera off) in a
    `Text` next to it, as in the example, for the screen reader.

## `createPeerMesh`: the whole room

One `RTCPeerConnection` per participant, with the media lanes (*slots*) negotiated
once. Same API as the web SDK.

```tsx
import { useEffect, useRef, useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import {
  createPeerMesh,
  MediaStreamView,
  useUserMedia,
  type MeshMessage,
  type MeshPeer,
  type MeshState,
  type PeerMesh,
} from 'tempest-react-native-sdk/webrtc';
import { createWebSocket } from 'tempest-react-native-sdk/ws';

type SignalFrame =
  | { type: 'welcome'; peers: string[] }
  | { type: 'peer-joined'; peerId: string }
  | { type: 'peer-left'; peerId: string }
  | (MeshMessage & { from: string });

export function CallScreen({ roomUrl }: { roomUrl: string }) {
  const [peers, setPeers] = useState<MeshPeer[]>([]);
  const [state, setState] = useState<MeshState>('connecting');
  const meshRef = useRef<PeerMesh | null>(null);
  const { stream } = useUserMedia();

  useEffect(() => {
    const socket = createWebSocket<SignalFrame>(roomUrl, {
      onMessage: ({ data }) => {
        const mesh = meshRef.current;
        if (!mesh) return;
        if (data.type === 'welcome') {
          for (const peerId of data.peers) void mesh.addPeer(peerId, { offerer: true });
        } else if (data.type === 'peer-joined') {
          void mesh.addPeer(data.peerId, { offerer: false });
        } else if (data.type === 'peer-left') {
          mesh.removePeer(data.peerId);
        } else {
          void mesh.accept(data);
        }
      },
    });
    const mesh = createPeerMesh({
      slots: [
        { name: 'mic', kind: 'audio' },
        { name: 'cam', kind: 'video' },
      ],
      send: (message) => socket.send(JSON.stringify(message)),
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      onPeers: setPeers,
      onState: (next) => setState(next),
      onNotice: (reason) => console.warn('mesh:', reason),
    });
    meshRef.current = mesh;
    return () => {
      mesh.stop();
      socket.close();
      meshRef.current = null;
    };
  }, [roomUrl]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    void mesh.setLocalTrack('mic', stream?.getAudioTracks()[0] ?? null);
    void mesh.setLocalTrack('cam', stream?.getVideoTracks()[0] ?? null);
  }, [stream]);

  return (
    <View style={{ flex: 1 }}>
      <Text>Call: {state}</Text>
      <FlatList
        data={peers}
        keyExtractor={(peer) => peer.peerId}
        renderItem={({ item }) => (
          <MediaStreamView stream={item.streams.cam ?? null} style={{ height: 240 }} />
        )}
      />
      <MediaStreamView stream={stream} mirror zOrder={1} style={{ width: 120, height: 160 }} />
    </View>
  );
}
```

The flow:

1. The server announces joins in order. Whoever **arrives later** offers
   (`offerer: true` for each peer already there); whoever was there only answers
   (`offerer: false`). Exactly one side of each link offers, so there is no *glare*.
2. Everything the mesh wants to send goes out through `send`; everything from the
   server comes in through `accept`.
3. `setLocalTrack(slot, track)` publishes a track on every link; `null` retracts
   (mutes) it **without renegotiating**: the slots were negotiated before any track
   existed.

### Options (`PeerMeshOptions`)

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `slots` | `readonly MeshSlot[]` | required | The lanes (`{ name, kind: 'audio' \| 'video' }`) every link negotiates. **The order is protocol**: both sides need the same list. |
| `send` | `(message: MeshMessage) => void` | required | Delivers a message to the peer named by `message.to`. |
| `iceServers` | `RTCIceServer[]` | — | STUN/TURN servers of every connection. |
| `onPeers` | `(peers: MeshPeer[]) => void` | — | The peer list or a stream changed. |
| `onState` | `(state: MeshState, detail?: string) => void` | — | The aggregate state changed. |
| `onDataChannel` | `(peerId, channel) => void` | — | The remote peer opened a data channel. |
| `onDataMessage` | `(peerId, label, data) => void` | — | A message arrived on any channel opened or accepted by the mesh. |
| `onNotice` | `(reason: string) => void` | — | Non-fatal failure: `"offer_refused"`, `"offer_failed"`, `"empty_local_offer_sdp"`, `"empty_local_answer_sdp"`, `"link_failed"` (a link's connection went `failed`; reported for every link, even with others up). |
| `acceptPeer` | `(peerId: string) => boolean` | accept all | Decides whether an offer from an unknown peer is answered (e.g. "is it on the room roster?"). A refusal reports `onNotice("offer_refused")`. |
| `quality` | `MeshQuality` | — | Initial encoder limits. |
| `stats` | `MeshStatsOptions` | — | Measures every link on a single timer. |
| `setLocalDescription` | `(connection, description) => Promise<unknown>` | `connection.setLocalDescription(description)` | Seam to rewrite the SDP on the way out (Opus). |

### The mesh (`PeerMesh`)

| Member | Description |
| --- | --- |
| `addPeer(peerId, { offerer })` | Opens a link. The first one loads native code and can throw `WebRtcUnavailableError`. |
| `removePeer(peerId)` | Closes a link (and its data channels) and gives its share of the uplink back to the others. |
| `accept(message)` | Feeds the mesh an `offer`, `answer` or `ice` from `message.from`. |
| `setLocalTrack(slot, track)` | Publishes (or retracts, with `null`) a track on every link. Overlapping calls on the same slot: the last one wins. |
| `applyQuality(quality)` | Applies encoder limits, divided by the room size. |
| `setIceServers(servers)` | Replaces the ICE servers for links opened from now on. |
| `stop()` | Closes everything and reports `closed`, **for good**. Tracks are not stopped: they are yours (`stopMediaStream`). To join again, create another mesh. |
| `peers` | The peers as the mesh sees them now. |
| `getConnection(peerId)` | A link's connection (`WebRtcPeerConnectionLike`) or `null`. The escape hatch for what the mesh does not model. |
| `openDataChannel(peerId, label, init?)` | Opens a data channel of your own (see below). |
| `sendData(peerId, data)` | Sends one message over the link's shared channel; queues until it opens. |
| `broadcast(data)` | `sendData` to every peer; returns how many it reached. |
| `onData(listener)` | Listens to what peers send with `sendData`/`broadcast`; returns the unsubscribe. |

Each `MeshPeer` carries `peerId`, `connection` (the `RTCPeerConnectionState`),
`streams` (inbound stream per slot name, `null` when the peer does not send that slot)
and `stats` (only with the `stats` option).

!!! info "Aggregate state"
    `onState(state, detail)` collapses every link into one state (`MeshState`):

    | State | Detail | When |
    | --- | --- | --- |
    | `"connecting"` | `"signaling"` or `"negotiating"` | Signalling, or links still negotiating. |
    | `"connected"` | — or `"alone"` | At least one link is up; `"alone"` = whoever arrived first is alone, not failing. |
    | `"reconnecting"` | `"ice_disconnected"` | No link is up and at least one is `disconnected`: ICE lost its path and may still recover. |
    | `"failed"` | the `peerId` | The **last** link's connection failed and it was dropped. Not terminal: the mesh still accepts peers. |
    | `"closed"` | — | `stop()` was called. |

    A link that goes `failed` or `closed` is removed from the peer list. Every failed link
    also calls `onNotice("link_failed")`, even when other links stay up, so a peer that
    drops out of a full room does not vanish silently.

## Data channels

Besides media, a link carries arbitrary messages (in-call chat, shared cursor,
reactions) over `RTCDataChannel`. For the common case the mesh already holds one channel
per link and sends over it:

```tsx
import { createPeerMesh, type MeshMessage } from 'tempest-react-native-sdk/webrtc';

export function createChatMesh(send: (message: MeshMessage) => void) {
  const mesh = createPeerMesh({ slots: [{ name: 'mic', kind: 'audio' }], send });

  const stopListening = mesh.onData((peerId, data) => {
    if (typeof data === 'string') console.log(`${peerId}: ${data}`);
  });

  return {
    mesh,
    say: (text: string) => mesh.broadcast(text),
    whisper: (peerId: string, text: string) => mesh.sendData(peerId, text),
    leave: () => {
      stopListening();
      mesh.stop();
    },
  };
}
```

- `sendData(peerId, data)` sends one message over the link's shared channel — the same
  one for every message, created by the offering side inside `addPeer` and adopted by the
  answering side. Before the channel opens (or, on the answering side, before it
  arrives) the message waits in a queue of up to `MESH_DATA_QUEUE_LIMIT` (256) and goes
  out in order once it opens. Returns `true` when sent or queued; `false` when there is
  no link for `peerId`, the mesh stopped, the channel closed or the queue is full.
- `broadcast(data)` does the same for every peer and returns how many it reached.
- `onData((peerId, data) => ...)` receives what the others sent with `sendData` and
  `broadcast`, and returns the unsubscribe function. `data` is `MeshData`
  (`string | ArrayBuffer | ArrayBufferView`).
- `removePeer` and `stop()` close every channel of the link — the shared one and those
  opened by `openDataChannel` or accepted in `onDataChannel` — and drop the queue.

### Your own channels

When you need other delivery guarantees (an unordered channel for the cursor, for
example), open a channel with your own label:

```tsx
import { createPeerMesh, type MeshMessage } from 'tempest-react-native-sdk/webrtc';

export function createCursorMesh(send: (message: MeshMessage) => void) {
  const mesh = createPeerMesh({
    slots: [{ name: 'mic', kind: 'audio' }],
    send,
    onDataMessage: (peerId, label, data) => {
      if (label === 'cursor' && typeof data === 'string') console.log(peerId, data);
    },
  });

  function openCursor(peerId: string) {
    return mesh.openDataChannel(peerId, 'cursor', { ordered: false, maxRetransmits: 0 });
  }

  return { mesh, openCursor };
}
```

- `openDataChannel(peerId, label, init?)` opens a channel on an existing link. Returns
  `null` when there is no link for `peerId`, the mesh is stopped or the connection
  does not implement `createDataChannel`. `init` (`WebRtcDataChannelInit`) takes
  `ordered`, `maxPacketLifeTime`, `maxRetransmits`, `protocol`, `negotiated` and `id`.
- `onDataChannel(peerId, channel)` fires when the **other side** opened a channel.
- `onDataMessage(peerId, label, data)` receives the messages of every channel opened
  by `openDataChannel` or accepted in `onDataChannel`.

!!! tip "Wait for `open`"
    Your own channel comes back with `readyState: "connecting"`. Send only after `open`
    (use `channel.onopen` or check `readyState === "open"`). `sendData` does not need
    this: it queues.

### `BOOTSTRAP_DATA_CHANNEL_LABEL`: why a web peer must filter it

A data channel only works if the initial offer carried the SCTP section. If only media
was negotiated, opening a channel later requires renegotiation, and on the
**answering** side that renegotiation stalls (the mesh only offers from the `offerer`
side). To avoid that, the offering side creates, inside `addPeer`, a hidden channel
labelled `BOOTSTRAP_DATA_CHANNEL_LABEL` (`"__tempest_bootstrap__"`). The SCTP section
then rides on the first offer and either side can open channels later without
renegotiating.

That is also the shared channel behind `sendData`/`broadcast`/`onData`. It never reaches
`onDataChannel`. A **web** peer that answers an offer from this SDK with its own code (a
raw `RTCPeerConnection`, for example) receives it in `ondatachannel`: either it filters
it, so it is not treated as an application channel, or it listens on it for what the
mesh sends with `sendData`:

```ts
const BOOTSTRAP_DATA_CHANNEL_LABEL = '__tempest_bootstrap__';

export function watchChannels(pc: RTCPeerConnection, onChannel: (channel: RTCDataChannel) => void) {
  pc.ondatachannel = (event) => {
    if (event.channel.label === BOOTSTRAP_DATA_CHANNEL_LABEL) return;
    onChannel(event.channel);
  };
}
```

## Measuring the link

### `useLinkStats`

Samples one connection's throughput, resolution and round trip:

```tsx
import { Text } from 'react-native';

import { useLinkStats, type PeerMesh } from 'tempest-react-native-sdk/webrtc';

export function LinkBadge({ mesh, peerId }: { mesh: PeerMesh; peerId: string }) {
  const stats = useLinkStats(mesh.getConnection(peerId), { intervalMs: 2000 });
  if (!stats) return <Text>measuring…</Text>;
  return (
    <Text>
      {stats.kbps} kbps · {stats.rttMs ?? '—'} ms · {stats.width}x{stats.height}@{stats.fps}
      {stats.relayed ? ' · TURN' : ''}
    </Text>
  );
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `intervalMs` | `number` | `2000` | Interval between samples (ms). |
| `pauseWhenHidden` | `boolean` | `true` | Stops measuring while the app is not in the foreground (only measuring stops, not the call). |
| `kind` | `LinkStatsKind` | `'video'` | What the throughput counts: `'video'`, `'audio'` or `'all'`. |

Returns `LinkStats | null` (`null` before the first sample). It samples only while the
connection is `"connected"`; coming back from a pause resets the rate baseline.
The same hook is also exported by `tempest-react-native-sdk/hooks`.

!!! info "Difference from web"
    "Hidden" is read from `AppState` (`background` and, on iOS, `inactive`) instead of
    the Page Visibility API.
    The SDK does not ship `react-native-webrtc`: the connection is typed only by
    `getStats()` + `connectionState`, so pass the one from the WebRTC module the app installed.

`LinkStats` carries:

| Field | Type | Description |
| --- | --- | --- |
| `kbps` | `number` | Outbound throughput since the previous sample. |
| `width`, `height`, `fps` | `number` | Of the largest stream sent. |
| `rttMs` | `number \| null` | Round trip of the candidate pair carrying the link. |
| `availableKbps` | `number \| null` | Uplink the transport estimates for the path. |
| `limitedBy` | `RTCQualityLimitationReason \| null` | What holds the picture back (`"bandwidth"`, `"cpu"`...). |
| `relayed` | `boolean` | Whether the link goes through a TURN relay. |

### In the mesh: the `stats` option

To measure **every** link, ask the mesh: it keeps one sampler per connection on a
single timer and fills `MeshPeer.stats`:

```tsx
import { createPeerMesh, type MeshMessage } from 'tempest-react-native-sdk/webrtc';

export function createMeasuredMesh(send: (message: MeshMessage) => void) {
  return createPeerMesh({
    slots: [{ name: 'cam', kind: 'video' }],
    send,
    stats: {
      intervalMs: 3000,
      kind: 'all',
      onStats: (peerId, stats) => console.log(peerId, stats.kbps, stats.limitedBy),
    },
  });
}
```

!!! warning
    With `stats`, `onPeers` fires on every interval (the new value lands on
    `MeshPeer.stats`). Do not ask for measuring if the screen shows none of it.

### Outside React: `createLinkStatsSampler` and the readers

`createLinkStatsSampler({ kind })` returns `{ read(report), sample(connection), reset() }`.
Use **one sampler per connection**: the rate is a delta between readings, and a shared
sampler subtracts one connection's counter from another's. Call `reset()` after an ICE
restart, a reconnect or a pause.

```tsx
import {
  createLinkStatsSampler,
  readAvailableOutgoingKbps,
  readQualityLimitation,
  readRelayed,
  readRoundTripMs,
  type WebRtcPeerConnectionLike,
} from 'tempest-react-native-sdk/webrtc';

export function watchLink(connection: WebRtcPeerConnectionLike) {
  const sampler = createLinkStatsSampler({ kind: 'video' });
  const timer = setInterval(async () => {
    const report = await connection.getStats();
    const stats = sampler.read(report);
    console.log(stats.kbps, readRoundTripMs(report), readAvailableOutgoingKbps(report));
    if (readQualityLimitation(report) === 'cpu') console.log('CPU is limiting the picture');
    if (readRelayed(report)) console.log('link via TURN');
  }, 2000);
  return () => clearInterval(timer);
}
```

## Quality and degradation

### `applyQuality`: the room divides the uplink

```tsx
import type { PeerMesh } from 'tempest-react-native-sdk/webrtc';

export async function applyCallQuality(mesh: PeerMesh) {
  await mesh.applyQuality({
    video: { cam: 1200 },
    audio: { mic: 32_000 },
    uplinkBudgetKbps: 4000,
    minVideoKbps: 300,
    maxFramerate: 30,
    degradationPreference: 'maintain-framerate',
    fluidFloorKbps: 900,
  });
}
```

Each peer sends **one copy of everything per participant**, so a comfortable cap in a
1↔1 call saturates the uplink with four people. `MeshQuality`:

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `video` | `Record<string, number \| null>` | — | Cap per video slot, in **kbps**. `null` = uncapped. Divided by the room size. |
| `audio` | `Record<string, number>` | — | Cap per audio slot, in **bps**. Never divided. |
| `maxFramerate` | `number` | — | Frame ceiling on every video encoding. |
| `degradationPreference` | `RTCDegradationPreference` | — | What the encoder gives up first. |
| `degradationAnchor` | `string` | — | Video slot that decides whether `maintain-framerate` still holds. Without it, the largest cap decides. |
| `uplinkBudgetKbps` | `number` | `6000` | Total uplink to divide among the peers. |
| `minVideoKbps` | `number` | `300` | Floor each video slot keeps after the division. |
| `fluidFloorKbps` | `number` | `900` | Below it, `maintain-framerate` becomes `maintain-resolution`. |

The mesh stores **what was asked for**: when the room empties (including through
`removePeer`), quality climbs back on its own.

### `scaleForRoom` and `resolveDegradation`

The two pure functions behind `applyQuality`, exported so the app can derive the
capture size from the **divided** budget (capturing 1080p for a room of four captures
pixels there are no bits to send):

```tsx
import { resolveDegradation, scaleForRoom, type MeshQuality } from 'tempest-react-native-sdk/webrtc';

const asked: MeshQuality = {
  video: { cam: 2500 },
  degradationPreference: 'maintain-framerate',
};

export function captureHeightFor(peerCount: number): number {
  const effective = scaleForRoom(asked, peerCount);
  const camKbps = effective.video?.cam ?? 2500;
  const preference = resolveDegradation(asked, effective);
  console.log(preference);
  return camKbps >= 1500 ? 720 : 480;
}
```

- `scaleForRoom(quality, peers)` divides nothing up to 1 peer; above that it divides
  the video caps by `uplinkBudgetKbps / peers`, honouring `minVideoKbps`. It never
  mutates the input.
- `resolveDegradation(asked, effective)` returns the preference to apply: keeps
  `maintain-framerate` while the budget is above `fluidFloorKbps`, switches to
  `maintain-resolution` below it, and returns `undefined` when nothing was asked.

## Opus and bitrate

### `tuneOpus` and `setTunedLocalDescription`

`tuneOpus(sdp, profiles)` rewrites the Opus `fmtp` line per audio m-line (index `0`,
`1`... or `mid`), or of all of them with a single profile.
`setTunedLocalDescription(connection, description, profiles)` applies the rewritten
SDP and, when the engine refuses it, falls back to the original: it returns `"tuned"`
or `"original"`. In the mesh, plug it into `setLocalDescription`:

```tsx
import {
  createPeerMesh,
  setTunedLocalDescription,
  type MeshMessage,
  type OpusProfile,
} from 'tempest-react-native-sdk/webrtc';

const VOICE: OpusProfile = { maxAverageBitrate: 32_000, fec: true, dtx: true, stereo: false };

export function createVoiceMesh(send: (message: MeshMessage) => void) {
  return createPeerMesh({
    slots: [{ name: 'mic', kind: 'audio' }],
    send,
    setLocalDescription: (connection, description) =>
      setTunedLocalDescription(connection, description, { 0: VOICE }),
  });
}
```

| `OpusProfile` field | Becomes | What for |
| --- | --- | --- |
| `maxAverageBitrate` | `maxaveragebitrate` | Cap asked of the **remote** encoder (what we receive). |
| `maxPlaybackRate` | `maxplaybackrate` | Highest sample rate worth decoding. |
| `stereo` | `stereo` and `sprop-stereo` | Two channels in both directions. |
| `fec` | `useinbandfec` | Rebuilds a lost packet: saves speech, smears music. |
| `dtx` | `usedtx` | Stops sending during silence: wrong for music. |
| `cbr` | `cbr` | Constant bitrate. |
| `extra` | whatever you write | An `fmtp` key not modelled. |

### `setSenderBitrate`

The other half: the Opus profile says what we want to **receive**;
`setSenderBitrate(sender, maxBitrate)` caps what we **send** (in bps, `null` lifts the
cap). It returns `false` when the engine refuses, and the call keeps running uncapped.
The mesh already uses it in `applyQuality`; call it by hand only on a sender you manage
yourself.

## Recap

- Install `react-native-webrtc` + `@config-plugins/react-native-webrtc`, add the plugin
  and use a **development build**: none of this opens in Expo Go.
- `isWebRtcAvailable()` to hide the call; `WebRtcUnavailableError` to handle it with
  `instanceof`.
- `useUserMedia` captures, `MediaStreamView` draws, `stopMediaStream` releases.
- `createPeerMesh` runs the room; signalling (`send`/`accept`) is yours, whoever arrives
  later offers, and `setLocalTrack(slot, null)` mutes without renegotiating.
- `onState` goes through `reconnecting` (`"ice_disconnected"`) and `failed` (the
  `peerId`); `onNotice("link_failed")` flags every link that dropped.
- Messages with `sendData`/`broadcast`/`onData` on the shared channel; your own channels
  with `openDataChannel`/`onDataChannel`/`onDataMessage`; a web peer filters (or listens
  on) `BOOTSTRAP_DATA_CHANNEL_LABEL`.
- `useLinkStats` or the `stats` option measure; `applyQuality` divides the uplink with a
  floor.
- Signalling over [WebSocket](websocket.md); audio outside calls in [Audio](audio.md).
