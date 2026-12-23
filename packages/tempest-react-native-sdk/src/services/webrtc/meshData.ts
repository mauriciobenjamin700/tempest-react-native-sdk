import type { WebRtcDataChannelLike } from './runtimeTypes';

/** What travels over a data channel. */
export type MeshData = string | ArrayBuffer | ArrayBufferView;

/**
 * Receives what a peer sent with `PeerMesh.sendData` or `PeerMesh.broadcast`.
 *
 * @param peerId - The peer the message came from.
 * @param data - The payload, as the channel delivered it.
 */
export type MeshDataListener = (peerId: string, data: MeshData) => void;

/**
 * How many messages a peer's lane holds while its channel is not open yet.
 * Past this, `sendData` refuses instead of growing the queue without bound
 * (a remote peer that never opens the channel would otherwise leak memory).
 */
export const MESH_DATA_QUEUE_LIMIT = 256;

/** The mesh's own channel to one peer and what waits for it to open. */
interface MeshDataLane {
  channel: WebRtcDataChannelLike | null;
  pending: MeshData[];
  channels: Set<WebRtcDataChannelLike>;
}

/** Per-peer data lanes: the shared channel, its send queue and every channel to close. */
export interface MeshDataLanes {
  /** Start tracking a peer, before its shared channel exists. */
  open: (peerId: string) => void;
  /**
   * Make `channel` the peer's shared channel: flush the queue once it opens and
   * hand its messages to the listeners while `isLive()` holds.
   */
  adopt: (peerId: string, channel: WebRtcDataChannelLike, isLive: () => boolean) => void;
  /** Remember an app channel so dropping the peer closes it too. */
  track: (peerId: string, channel: WebRtcDataChannelLike) => void;
  /**
   * Send now when the channel is open, queue while it is still connecting.
   *
   * @returns `false` when there is no lane, the channel closed or the queue is full.
   */
  send: (peerId: string, data: MeshData) => boolean;
  /** Close every channel of one peer and forget its queue. */
  drop: (peerId: string) => void;
  /** Close every channel of every peer. */
  clear: () => void;
  /** Subscribe to shared-channel messages; returns the unsubscribe. */
  subscribe: (listener: MeshDataListener) => () => void;
}

/**
 * Listen to one channel event without displacing a handler the app may set.
 *
 * `addEventListener` when the engine has it; otherwise the `on<type>` property
 * is wrapped, keeping whatever handler was there.
 *
 * @param channel - The channel.
 * @param type - `open` or `message`.
 * @param listener - The listener.
 */
export function onChannelEvent(
  channel: WebRtcDataChannelLike,
  type: 'open' | 'message',
  listener: (event: { data: MeshData }) => void
): void {
  if (typeof channel.addEventListener === 'function') {
    channel.addEventListener(type, listener);
    return;
  }
  const key = type === 'open' ? 'onopen' : 'onmessage';
  const previous = channel[key] as ((event: { data: MeshData }) => void) | null;
  channel[key] = ((event: { data: MeshData }): void => {
    listener(event);
    previous?.(event);
  }) as WebRtcDataChannelLike['onopen'];
}

/**
 * Close a channel, ignoring an engine that throws on a channel already closed.
 *
 * @param channel - The channel to close.
 */
function closeQuietly(channel: WebRtcDataChannelLike): void {
  try {
    channel.close();
  } catch {
    return;
  }
}

/**
 * Build the data lanes a mesh keeps, one per peer.
 *
 * @returns The lanes.
 */
export function createMeshDataLanes(): MeshDataLanes {
  const lanes = new Map<string, MeshDataLane>();
  const listeners = new Set<MeshDataListener>();

  const flush = (lane: MeshDataLane): void => {
    const channel = lane.channel;
    if (channel === null || channel.readyState !== 'open') return;
    for (const data of lane.pending.splice(0, lane.pending.length)) channel.send(data);
  };

  const drop = (peerId: string): void => {
    const lane = lanes.get(peerId);
    if (lane === undefined) return;
    lanes.delete(peerId);
    lane.pending.length = 0;
    for (const channel of lane.channels) closeQuietly(channel);
  };

  return {
    open: (peerId) => {
      if (!lanes.has(peerId)) lanes.set(peerId, { channel: null, pending: [], channels: new Set() });
    },
    adopt: (peerId, channel, isLive) => {
      const lane = lanes.get(peerId);
      if (lane === undefined) return;
      lane.channel = channel;
      lane.channels.add(channel);
      onChannelEvent(channel, 'open', () => {
        if (isLive() && lanes.get(peerId) === lane) flush(lane);
      });
      onChannelEvent(channel, 'message', (event) => {
        if (!isLive()) return;
        for (const listener of [...listeners]) listener(peerId, event.data);
      });
      flush(lane);
    },
    track: (peerId, channel) => {
      lanes.get(peerId)?.channels.add(channel);
    },
    send: (peerId, data) => {
      const lane = lanes.get(peerId);
      if (lane === undefined) return false;
      const state = lane.channel?.readyState ?? 'connecting';
      if (state === 'open' && lane.channel !== null) {
        flush(lane);
        lane.channel.send(data);
        return true;
      }
      if (state !== 'connecting' || lane.pending.length >= MESH_DATA_QUEUE_LIMIT) return false;
      lane.pending.push(data);
      return true;
    },
    drop,
    clear: () => {
      for (const peerId of [...lanes.keys()]) drop(peerId);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
