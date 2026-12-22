import type { LinkStats, LinkStatsKind } from './linkStats';
import type {
  WebRtcDataChannelLike,
  WebRtcMediaStreamLike,
  WebRtcPeerConnectionLike,
  WebRtcSessionDescriptionInit,
} from './runtimeTypes';
import type { MeshQuality } from './types';

/** What a slot carries. */
export type MeshSlotKind = 'audio' | 'video';

/**
 * One media lane, negotiated once and reused for the life of the link.
 *
 * The order of the slot list is the wire protocol: the offerer allocates one
 * m-line per slot in this order, so a slot's `mid` is its ordinal and both ends
 * read the same identity off it. Reorder the list and the two sides disagree
 * about which lane carries the camera.
 */
export interface MeshSlot {
  /** Stable name the caller uses in `PeerMesh.setLocalTrack`. */
  name: string;
  /** Whether the lane carries audio or video. */
  kind: MeshSlotKind;
}

/** A message the mesh produces and accepts. The transport is the caller's. Same as the web SDK. */
export type MeshMessage =
  | { type: 'offer'; to: string; from?: string; sdp: string }
  | { type: 'answer'; to: string; from?: string; sdp: string }
  | {
      type: 'ice';
      to: string;
      from?: string;
      candidate: string | null;
      sdpMid: string | null;
      sdpMLineIndex: number | null;
    };

/** One remote participant, as the mesh currently sees it. */
export interface MeshPeer {
  /** The id the caller registered this peer under. */
  peerId: string;
  /** The connection's own state, straight from `RTCPeerConnection`. */
  connection: RTCPeerConnectionState;
  /**
   * Inbound stream per slot name, `null` for a slot the peer is not sending.
   * Render one with `MediaStreamView`.
   */
  streams: Record<string, WebRtcMediaStreamLike | null>;
  /**
   * The last sample for this link, when the mesh was asked to measure.
   *
   * Absent unless {@link PeerMeshOptions.stats} was given: measuring costs a
   * `getStats()` per link per tick, and a mesh that shows no badge should not
   * pay it.
   */
  stats?: LinkStats;
}

/**
 * The single state a call badge shows.
 *
 * - `connecting` — signalling (`"signaling"`) or links still negotiating
 *   (`"negotiating"`).
 * - `connected` — at least one link is up. Also covers being alone in the
 *   room (`"alone"`): a mesh with no peers has nothing to connect to and is
 *   not failing.
 * - `reconnecting` — no link is up and at least one is `disconnected`
 *   (`"ice_disconnected"`): ICE lost its path and may still recover.
 * - `failed` — the last link's connection `failed` and was dropped; the
 *   detail is that peer's id. Not terminal: the mesh still accepts peers.
 *   Every failed link also reports `onNotice("link_failed")`, even when
 *   other links stay up.
 * - `closed` — `stop()` was called.
 */
export type MeshState = 'connecting' | 'connected' | 'reconnecting' | 'failed' | 'closed';

/**
 * Ask the mesh to measure its own links.
 *
 * The mesh keeps **one sampler per connection** (the rate is a delta, so a
 * sampler shared across peers reports nonsense) on a single timer, and only
 * samples links whose connection is `connected`.
 */
export interface MeshStatsOptions {
  /** How often to sample each connected link, in milliseconds. Default `2000`. */
  intervalMs?: number;
  /** Which media the throughput counts. Passed straight to the sampler. */
  kind?: LinkStatsKind;
  /**
   * Called with each link's sample, as it is taken. The same value lands on
   * {@link MeshPeer.stats}, so measuring makes {@link PeerMeshOptions.onPeers}
   * fire on the interval.
   */
  onStats?: (peerId: string, stats: LinkStats) => void;
}

/** Options for `createPeerMesh`. Same shape as the web SDK. */
export interface PeerMeshOptions {
  /** The lanes every link negotiates, in the order they are allocated. */
  slots: readonly MeshSlot[];
  /** Send one message to the peer named by `to`. The transport is yours. */
  send: (message: MeshMessage) => void;
  /** ICE servers for every connection this mesh opens. */
  iceServers?: RTCIceServer[];
  /** Called whenever the peer list or any peer's streams change. */
  onPeers?: (peers: MeshPeer[]) => void;
  /** Called when the aggregate state changes, with an optional detail. */
  onState?: (state: MeshState, detail?: string) => void;
  /** Called when a remote peer opens a data channel. */
  onDataChannel?: (peerId: string, channel: WebRtcDataChannelLike) => void;
  /** Called when a message arrives on any data channel opened or accepted by the mesh. */
  onDataMessage?: (
    peerId: string,
    label: string,
    data: string | ArrayBuffer | ArrayBufferView,
  ) => void;
  /** Called for a failure worth surfacing that is not fatal to the mesh. */
  onNotice?: (reason: string) => void;
  /**
   * Decide whether an offer from a peer the mesh has no link to is answered.
   *
   * By default any offer that reaches `PeerMesh.accept` is answered, opening a
   * link and publishing the local tracks to it. Pass a gate — typically "is
   * this user in the room roster" — to make that the app's decision too. A
   * refused offer opens nothing and reports `onNotice("offer_refused")`. Peers
   * added with `addPeer` are not asked.
   *
   * @param peerId - The `from` of the offer.
   * @returns `true` to answer it.
   */
  acceptPeer?: (peerId: string) => boolean;
  /** Initial encoder limits. */
  quality?: MeshQuality;
  /** Measure every link, on one timer the mesh owns. See {@link MeshStatsOptions}. */
  stats?: MeshStatsOptions;
  /**
   * Applies a local description, so the SDP can be rewritten on the way out.
   *
   * Defaults to `connection.setLocalDescription(description)`. The seam exists
   * for `setTunedLocalDescription`: the mesh creates every offer and answer,
   * so this is the only place left to put the Opus rewrite. Profiles are keyed
   * by audio m-line position, which the slot list fixes.
   *
   * @example
   * setLocalDescription: (connection, description) =>
   *   setTunedLocalDescription(connection, description, { 0: MIC_PROFILE }),
   */
  setLocalDescription?: (
    connection: WebRtcPeerConnectionLike,
    description: WebRtcSessionDescriptionInit
  ) => Promise<unknown>;
}
