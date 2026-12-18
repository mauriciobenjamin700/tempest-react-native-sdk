import type { MeshSlot } from './meshTypes';
import { webRtcRuntime } from './runtime';
import type { WebRtcPeerConnectionLike, WebRtcTransceiverLike } from './runtimeTypes';

/** One remote peer's connection and everything the mesh tracks about it. */
export interface PeerLink {
  /** The id the peer was added under. */
  peerId: string;
  /** The connection. */
  pc: WebRtcPeerConnectionLike;
  /**
   * Transceivers in slot order, held explicitly so slot lookup stays O(1) and
   * cannot drift if the engine reorders `getTransceivers()`.
   */
  transceivers: WebRtcTransceiverLike[];
  /** Candidates that arrived before the remote description they belong to. */
  pendingCandidates: RTCIceCandidateInit[];
  /** Whether `setRemoteDescription` has landed, which gates the queue. */
  remoteReady: boolean;
  /** Whether an offer is in flight, so a re-entrant call does not stack one. */
  makingOffer: boolean;
  /** Whether this side offers. Exactly one side of a link does. */
  isOfferer: boolean;
}

/**
 * Open a connection with the policies a mesh needs.
 *
 * @param iceServers - STUN/TURN servers.
 * @returns A `react-native-webrtc` `RTCPeerConnection`.
 * @throws {WebRtcUnavailableError} When `react-native-webrtc` is not in the binary.
 */
export function createPeerConnection(iceServers: RTCIceServer[]): WebRtcPeerConnectionLike {
  const { RTCPeerConnection } = webRtcRuntime();
  return new RTCPeerConnection({
    iceServers,
    bundlePolicy: 'max-bundle',
    rtcpMuxPolicy: 'require',
  });
}

/**
 * Resolve which slot a transceiver carries.
 *
 * The offerer allocates the m-lines in slot order, so a transceiver's `mid` is
 * its ordinal and both ends read the same one: `mid` is the slot's wire
 * identity. Position in the link's own array is only a fallback, because an
 * answering engine appends negotiated transceivers after any it already held.
 *
 * @param transceiver - The transceiver a track arrived on.
 * @param link - The link it belongs to.
 * @param slots - The mesh's slot list.
 * @returns The slot, or `null` when neither route names one.
 */
export function slotOf(
  transceiver: WebRtcTransceiverLike,
  link: PeerLink,
  slots: readonly MeshSlot[]
): MeshSlot | null {
  const ordinal = Number(transceiver.mid);
  if (transceiver.mid !== null && Number.isInteger(ordinal) && slots[ordinal]) {
    return slots[ordinal];
  }
  const index = link.transceivers.indexOf(transceiver);
  return index >= 0 ? (slots[index] ?? null) : null;
}

/**
 * Add one candidate, treating a rejection as non-fatal.
 *
 * An engine that rejects a single candidate still connects over the others, so
 * the failure is dropped rather than surfaced.
 *
 * @param link - The link the candidate belongs to.
 * @param candidate - The candidate.
 */
async function addCandidate(link: PeerLink, candidate: RTCIceCandidateInit): Promise<void> {
  try {
    await link.pc.addIceCandidate(candidate);
  } catch {
    return;
  }
}

/**
 * Feed a link every candidate that arrived before its remote description.
 *
 * `addIceCandidate` rejects while there is no remote description, and
 * candidates routinely beat the offer or answer they belong to. Without the
 * queue the connection loses them and sits in `checking` until it times out.
 *
 * @param link - The link whose queue is drained.
 */
export async function drainCandidates(link: PeerLink): Promise<void> {
  const queued = link.pendingCandidates.splice(0, link.pendingCandidates.length);
  for (const candidate of queued) await addCandidate(link, candidate);
}

/**
 * Hand a candidate to the connection, or park it until the description lands.
 *
 * @param link - The link the candidate belongs to.
 * @param init - The candidate, already in `RTCIceCandidateInit` shape.
 */
export async function acceptCandidate(link: PeerLink, init: RTCIceCandidateInit): Promise<void> {
  if (!link.remoteReady) {
    link.pendingCandidates.push(init);
    return;
  }
  await addCandidate(link, init);
}

/**
 * Adopt the transceivers a remote offer created, in `mid` order.
 *
 * The answering side allocates nothing up front: applying a remote offer
 * creates one transceiver per m-line, and engines do not reuse transceivers
 * made beforehand. Each adopted transceiver is switched to `sendrecv` so this
 * side may publish on it too.
 *
 * @param link - The link that just applied a remote offer.
 */
export function adoptTransceivers(link: PeerLink): void {
  link.transceivers = link.pc
    .getTransceivers()
    .filter((transceiver) => transceiver.mid !== null)
    .sort((a, b) => Number(a.mid) - Number(b.mid));
  for (const transceiver of link.transceivers) {
    if (transceiver.direction !== 'sendrecv') transceiver.direction = 'sendrecv';
  }
}
