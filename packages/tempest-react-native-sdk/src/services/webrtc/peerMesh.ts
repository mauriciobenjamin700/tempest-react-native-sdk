import {
  createMeshDataLanes,
  onChannelEvent,
  type MeshData,
  type MeshDataListener,
} from './meshData';
import { createLinkStatsSampler, type LinkStats, type LinkStatsSampler } from './linkStats';
import { applyQualityToLink, resolveDegradation, scaleForRoom } from './meshQuality';
import type { MeshMessage, MeshPeer, MeshStatsOptions, PeerMeshOptions } from './meshTypes';
import {
  acceptCandidate,
  adoptTransceivers,
  createPeerConnection,
  drainCandidates,
  slotOf,
  type PeerLink,
} from './peerLink';
import { webRtcRuntime } from './runtime';
import type {
  WebRtcDataChannelEventLike,
  WebRtcDataChannelInit,
  WebRtcDataChannelLike,
  WebRtcIceCandidateEventLike,
  WebRtcMediaStreamLike,
  WebRtcMediaStreamTrackLike,
  WebRtcPeerConnectionLike,
  WebRtcSessionDescriptionInit,
  WebRtcTrackEventLike,
  WebRtcTransceiverLike,
} from './runtimeTypes';
import type { MeshQuality } from './types';

/** What a negotiation step returns once its link is gone. */
const GONE = Symbol('gone');
/**
 * Label of the hidden SCTP bootstrap channel opened by offerers in `addPeer`
 * so either peer (including answerers) can open data channels without stalling
 * on renegotiation. A web peer answering an offer from this SDK should ignore
 * channels with this label in its `ondatachannel` handler.
 */
export const BOOTSTRAP_DATA_CHANNEL_LABEL = '__tempest_bootstrap__';

/** A running mesh. Same API as the web SDK. */
export interface PeerMesh {
  /**
   * Open a link to a peer.
   *
   * `offerer` decides which side sends the offer, and exactly one side of each
   * link must say `true`. Drive it from the arrival order your server already
   * imposes — the peer that joined later offers — which avoids glare by
   * construction.
   *
   * @throws {WebRtcUnavailableError} When `react-native-webrtc` is not in the binary.
   */
  addPeer: (peerId: string, options: { offerer: boolean }) => Promise<void>;
  /**
   * Close one link, and every data channel on it, and give its share of the
   * uplink back to the others.
   */
  removePeer: (peerId: string) => void;
  /** Feed the mesh an `offer`, `answer` or `ice` message from `from`. */
  accept: (message: MeshMessage & { from: string }) => Promise<void>;
  /**
   * Publish or retract one slot across every live link.
   *
   * `null` retracts: the sender keeps its negotiated transceiver and stops
   * producing, which mutes a microphone without renegotiating. The m-lines
   * were allocated before any track existed, so toggling never costs an
   * offer/answer round per peer.
   */
  setLocalTrack: (slot: string, track: WebRtcMediaStreamTrackLike | null) => Promise<void>;
  /** Apply encoder limits, divided by the current size of the room. */
  applyQuality: (quality: MeshQuality) => Promise<void>;
  /** Replace the ICE servers used for links opened from now on. */
  setIceServers: (servers: RTCIceServer[]) => void;
  /**
   * Close every link, forget the local tracks and report `closed` — for good.
   *
   * A stopped mesh drops every later `accept`, `addPeer`, `setLocalTrack` and
   * `applyQuality`, and every negotiation still awaiting the engine, so a call
   * that reports `closed` never sends the microphone or camera again. The
   * tracks themselves are not stopped: they belong to the caller. To join
   * again, create a new mesh.
   */
  stop: () => void;
  /** The peers as the mesh currently sees them. */
  readonly peers: MeshPeer[];
  /**
   * The connection carrying one peer's link, or `null` — the escape hatch for
   * everything the mesh does not model (`getStats()`, data channels, ...).
   *
   * @param peerId - The id the peer was added under.
   * @returns The connection, or `null` when there is no link for that id.
   */
  getConnection: (peerId: string) => WebRtcPeerConnectionLike | null;
  /**
   * Open a data channel on an existing peer connection.
   *
   * Offerers negotiate a bootstrap channel during `addPeer` so the SCTP
   * section is included in the initial offer, letting either side (including
   * the answerer) open channels without renegotiation stalling.
   *
   * Returns `null` when no link exists for `peerId`, the mesh is stopped, or
   * the underlying `RTCPeerConnection` does not implement `createDataChannel`.
   */
  openDataChannel: (
    peerId: string,
    label: string,
    init?: WebRtcDataChannelInit,
  ) => WebRtcDataChannelLike | null;
  /**
   * Send one message to a peer over the link's shared data channel.
   *
   * The channel is the one the offerer opens in `addPeer`
   * ({@link BOOTSTRAP_DATA_CHANNEL_LABEL}), reused for every message, so no
   * channel is created per send. Before it opens (or, on the answering side,
   * before it arrives) messages wait in a queue of up to
   * `MESH_DATA_QUEUE_LIMIT` and go out in order once it opens.
   *
   * @param peerId - The id the peer was added under.
   * @param data - Text or binary payload.
   * @returns `true` when sent or queued; `false` when there is no link for
   *   `peerId`, the mesh stopped, the channel closed or the queue is full.
   */
  sendData: (peerId: string, data: MeshData) => boolean;
  /**
   * Send one message to every peer, as {@link PeerMesh.sendData} does.
   *
   * @param data - Text or binary payload.
   * @returns How many peers it was sent or queued to.
   */
  broadcast: (data: MeshData) => number;
  /**
   * Listen to what peers send with `sendData` / `broadcast`.
   *
   * @param listener - Called with the sender's id and the payload.
   * @returns Unsubscribe.
   */
  onData: (listener: MeshDataListener) => () => void;
}

/**
 * One `RTCPeerConnection` per peer, with the slots negotiated up front. Same
 * API as the web SDK, over `react-native-webrtc`.
 *
 * The signalling protocol stays yours: this produces and accepts three message
 * shapes (`offer`, `answer`, `ice`) and leaves delivery, room membership and
 * identity to your server. Creating the mesh does not touch the native module;
 * the first `addPeer` (or the first inbound offer) does, and throws
 * `WebRtcUnavailableError` when `react-native-webrtc` is missing.
 *
 * @param options - See {@link PeerMeshOptions}.
 * @returns The mesh.
 *
 * @example
 * const mesh = createPeerMesh({
 *   slots: [
 *     { name: 'mic', kind: 'audio' },
 *     { name: 'cam', kind: 'video' },
 *   ],
 *   send: (message) => socket.send(message),
 *   onPeers: setPeers,
 * });
 * socket.onMessage = (message) => void mesh.accept(message);
 * await mesh.addPeer('peer-2', { offerer: true });
 * await mesh.setLocalTrack('mic', stream.getAudioTracks()[0] ?? null);
 */
export function createPeerMesh(options: PeerMeshOptions): PeerMesh {
  const { slots, send } = options;
  const links = new Map<string, PeerLink>();
  const peers = new Map<string, MeshPeer>();
  const localTracks = new Map<string, WebRtcMediaStreamTrackLike | null>();
  const slotWrites = new Map<string, Promise<void>>();
  let iceServers = options.iceServers ?? [];
  const describe =
    options.setLocalDescription ??
    ((connection: WebRtcPeerConnectionLike, description: WebRtcSessionDescriptionInit) =>
      connection.setLocalDescription(description));
  let quality: MeshQuality = options.quality ?? {};
  let stopped = false;
  const samplers = new Map<string, LinkStatsSampler>();
  let statsTimer: ReturnType<typeof setInterval> | null = null;
  const lanes = createMeshDataLanes();

  const emptyStreams = (): Record<string, WebRtcMediaStreamLike | null> =>
    Object.fromEntries(slots.map((slot) => [slot.name, null]));

  const emitPeers = (): void => {
    options.onPeers?.([...peers.values()].map((peer) => ({ ...peer })));
  };

  /**
   * Whether a link is still the one the mesh holds for its peer.
   *
   * @param link - The link a continuation is about to touch.
   * @returns `false` once the mesh stopped or the link was removed or replaced.
   */
  const isLive = (link: PeerLink): boolean => !stopped && links.get(link.peerId) === link;

  /**
   * Await one negotiation step, and tell the caller whether to go on.
   *
   * A rejection on a link that is no longer live is swallowed (the call hung
   * up under it); one on a live link is rethrown untouched.
   *
   * @param link - The link the step negotiates on.
   * @param step - The pending engine call.
   * @returns The step's value, or {@link GONE} when the link stopped being live.
   */
  const whileLive = async <T>(link: PeerLink, step: Promise<T>): Promise<T | typeof GONE> => {
    try {
      const value = await step;
      return isLive(link) ? value : GONE;
    } catch (error) {
      if (!isLive(link)) return GONE;
      throw error;
    }
  };

  /**
   * Sample every connected link once, one sampler per connection. A link
   * whose `getStats()` rejects is skipped for this tick, and a sample is only
   * kept when the link is still the same object after the await.
   *
   * @param settings - The measuring options, already known to be present.
   */
  const sampleLinks = async (settings: MeshStatsOptions): Promise<void> => {
    if (stopped) return;
    let changed = false;

    for (const link of [...links.values()]) {
      if (link.pc.connectionState !== 'connected') continue;
      let sampler = samplers.get(link.peerId);
      if (sampler === undefined) {
        sampler = createLinkStatsSampler(settings.kind === undefined ? {} : { kind: settings.kind });
        samplers.set(link.peerId, sampler);
      }
      let stats: LinkStats;
      try {
        stats = await sampler.sample(link.pc);
      } catch {
        continue;
      }
      const peer = peers.get(link.peerId);
      if (!isLive(link) || peer === undefined) continue;
      peer.stats = stats;
      changed = true;
      settings.onStats?.(link.peerId, stats);
    }

    if (changed) emitPeers();
  };

  /** Keep the single stats timer alive exactly while there is a link to measure. */
  const syncStatsTimer = (): void => {
    const settings = options.stats;
    if (settings === undefined) return;
    const wanted = !stopped && links.size > 0;
    if (wanted && statsTimer === null) {
      statsTimer = setInterval(() => void sampleLinks(settings), settings.intervalMs ?? 2000);
      return;
    }
    if (!wanted && statsTimer !== null) {
      clearInterval(statsTimer);
      statsTimer = null;
    }
  };

  /**
   * Collapse the per-link states into the one badge a call shows.
   *
   * Any `connected` link wins (`connected`); otherwise a `disconnected` link —
   * ICE lost its path and may still recover — reports `reconnecting` with
   * `"ice_disconnected"`; otherwise a live link is still `connecting`. With no
   * links the mesh is `connected` (`"alone"`), unless the last link just
   * failed: then `failed`, with the peer id as the detail.
   *
   * @param failedPeerId - The peer whose link failed and was just dropped.
   */
  const refreshState = (failedPeerId?: string): void => {
    if (stopped) return;
    const states = [...links.values()].map((link) => link.pc.connectionState);
    if (states.some((state) => state === 'connected')) options.onState?.('connected');
    else if (states.some((state) => state === 'disconnected')) {
      options.onState?.('reconnecting', 'ice_disconnected');
    } else if (states.length > 0) options.onState?.('connecting', 'negotiating');
    else if (failedPeerId !== undefined) options.onState?.('failed', failedPeerId);
    else options.onState?.('connected', 'alone');
  };

  const applyQuality = async (next: MeshQuality): Promise<void> => {
    if (stopped) return;
    quality = next;
    const effective = scaleForRoom(next, links.size);
    const degradation = resolveDegradation(next, effective);
    for (const link of links.values()) {
      await applyQualityToLink(link.transceivers, slots, effective, degradation);
    }
  };

  const makeOffer = async (link: PeerLink): Promise<void> => {
    if (link.makingOffer) return;
    link.makingOffer = true;
    try {
      const offer = await link.pc.createOffer();
      if (!isLive(link)) return;
      if (!offer.sdp) {
        options.onNotice?.('empty_local_offer_sdp');
        return;
      }
      await describe(link.pc, offer);
      if (!isLive(link)) return;
      send({ type: 'offer', to: link.peerId, sdp: link.pc.localDescription?.sdp ?? offer.sdp });
    } catch {
      if (isLive(link)) options.onNotice?.('offer_failed');
    } finally {
      link.makingOffer = false;
    }
  };

  /**
   * Wrap an inbound track in the stream the caller renders: the event's own
   * stream when the sender named one, else a new `MediaStream` around the track.
   *
   * @param event - The track event.
   * @param track - Its track, already known to be present.
   * @returns The stream to show for the slot.
   */
  const streamFor = (
    event: WebRtcTrackEventLike,
    track: WebRtcMediaStreamTrackLike
  ): WebRtcMediaStreamLike => {
    const provided = event.streams[0];
    if (provided) return provided;
    const { MediaStream } = webRtcRuntime();
    return new MediaStream([track]);
  };

  const attachRemoteTrack = (link: PeerLink, event: WebRtcTrackEventLike): void => {
    const slot = slotOf(event.transceiver, link, slots);
    const peer = peers.get(link.peerId);
    const track = event.track;
    if (!slot || !peer || !track) return;

    peer.streams = { ...peer.streams, [slot.name]: streamFor(event, track) };
    track.onended = (): void => {
      const current = peers.get(link.peerId);
      if (!current) return;
      current.streams = { ...current.streams, [slot.name]: null };
      emitPeers();
    };
    emitPeers();
  };

  /**
   * Queue one write behind every earlier write to the same slot, so two writes
   * to one slot never run at once and a later write always finishes later.
   *
   * @param slot - The slot name.
   * @param write - The write to run once the earlier ones have finished.
   * @returns The queued write.
   */
  const enqueueWrite = (slot: string, write: () => Promise<void>): Promise<void> => {
    const queued = (slotWrites.get(slot) ?? Promise.resolve()).then(write);
    slotWrites.set(slot, queued);
    return queued;
  };

  /**
   * Put a slot's current track on one link's sender. The track is read when
   * the write runs, so the last `setLocalTrack` wins; a refusal belongs to a
   * link that is tearing down and is not an error.
   *
   * @param link - The link to write onto.
   * @param slot - The slot name.
   * @param index - The slot's position in `slots`, which is its transceiver.
   */
  const writeSlot = async (link: PeerLink, slot: string, index: number): Promise<void> => {
    const transceiver = link.transceivers[index];
    if (!transceiver || !isLive(link)) return;
    try {
      await transceiver.sender.replaceTrack(localTracks.get(slot) ?? null);
    } catch {
      return;
    }
  };

  /**
   * Publish every held local track onto a link whose transceivers now exist.
   *
   * @param link - The link to publish onto.
   * @returns Resolves once every slot's write ran.
   */
  const attachLocalTracks = (link: PeerLink): Promise<unknown> =>
    Promise.all(
      slots.map((slot, index) => enqueueWrite(slot.name, () => writeSlot(link, slot.name, index)))
    );

  /**
   * Close and forget one link.
   *
   * @param peerId - The peer to drop.
   * @param failed - Whether the link is dropped because its connection
   *   `failed`, so the aggregate state can report it.
   */
  const dropPeer = (peerId: string, failed: boolean): void => {
    if (stopped) return;
    const link = links.get(peerId);
    if (link) {
      link.pc.close();
      links.delete(peerId);
    }
    lanes.drop(peerId);
    peers.delete(peerId);
    samplers.delete(peerId);
    void applyQuality(quality);
    syncStatsTimer();
    emitPeers();
    refreshState(failed ? peerId : undefined);
  };

  const removePeer = (peerId: string): void => dropPeer(peerId, false);

  /**
   * Remember an app channel so `removePeer` closes it, and forward its
   * messages to `onDataMessage` while the link is live.
   *
   * @param link - The link the channel belongs to.
   * @param channel - A channel opened by `openDataChannel` or accepted from the peer.
   */
  const trackAppChannel = (link: PeerLink, channel: WebRtcDataChannelLike): void => {
    lanes.track(link.peerId, channel);
    if (!options.onDataMessage) return;
    onChannelEvent(channel, 'message', (event) => {
      if (!isLive(link)) return;
      options.onDataMessage?.(link.peerId, channel.label, event.data);
    });
  };

  const wireHandlers = (link: PeerLink): void => {
    const { pc, peerId } = link;
    pc.onicecandidate = (event: WebRtcIceCandidateEventLike): void => {
      send({
        type: 'ice',
        to: peerId,
        candidate: event.candidate?.candidate ?? null,
        sdpMid: event.candidate?.sdpMid ?? null,
        sdpMLineIndex: event.candidate?.sdpMLineIndex ?? null,
      });
    };
    pc.ontrack = (event: WebRtcTrackEventLike): void => attachRemoteTrack(link, event);
    pc.ondatachannel = (event: WebRtcDataChannelEventLike): void => {
      if (!isLive(link)) return;
      const channel = event.channel;
      if (channel.label === BOOTSTRAP_DATA_CHANNEL_LABEL) {
        lanes.adopt(peerId, channel, () => isLive(link));
        return;
      }
      trackAppChannel(link, channel);
      options.onDataChannel?.(link.peerId, channel);
    };
    pc.onconnectionstatechange = (): void => {
      if (!isLive(link)) return;
      const peer = peers.get(peerId);
      if (peer) peer.connection = pc.connectionState;
      if (pc.connectionState === 'failed') {
        options.onNotice?.('link_failed');
        dropPeer(peerId, true);
        return;
      }
      if (pc.connectionState === 'closed') {
        removePeer(peerId);
        return;
      }
      emitPeers();
      refreshState();
    };
    pc.onnegotiationneeded = (): void => {
      if (link.isOfferer) void makeOffer(link);
    };
  };

  const addPeer = async (peerId: string, { offerer }: { offerer: boolean }): Promise<void> => {
    if (stopped || links.has(peerId)) return;

    const pc = createPeerConnection(iceServers);
    let transceivers: WebRtcTransceiverLike[] = [];
    if (offerer) {
      try {
        transceivers = slots.map((slot) => pc.addTransceiver(slot.kind, { direction: 'sendrecv' }));
      } catch (error) {
        pc.close();
        throw error;
      }
    }
    const link: PeerLink = {
      peerId,
      pc,
      transceivers,
      pendingCandidates: [],
      remoteReady: false,
      makingOffer: false,
      isOfferer: offerer,
    };
    links.set(peerId, link);
    peers.set(peerId, {
      peerId,
      connection: pc.connectionState,
      streams: peers.get(peerId)?.streams ?? emptyStreams(),
    });

    if (offerer) {
      await attachLocalTracks(link);
      if (!isLive(link)) return;
    }

    if (!offerer) lanes.open(peerId);
    wireHandlers(link);
    syncStatsTimer();
    emitPeers();
    refreshState();
    if (offerer) {
      if (typeof link.pc.createDataChannel === 'function') {
        lanes.open(peerId);
        lanes.adopt(peerId, link.pc.createDataChannel(BOOTSTRAP_DATA_CHANNEL_LABEL), () =>
          isLive(link)
        );
      }
      await makeOffer(link);
    }
  };

  const acceptOffer = async (from: string, sdp: string): Promise<void> => {
    if (!links.has(from)) {
      if (options.acceptPeer && !options.acceptPeer(from)) {
        options.onNotice?.('offer_refused');
        return;
      }
      await addPeer(from, { offerer: false });
    }
    const link = links.get(from);
    if (!link || !isLive(link)) return;

    if ((await whileLive(link, link.pc.setRemoteDescription({ type: 'offer', sdp }))) === GONE) {
      return;
    }
    link.remoteReady = true;
    await drainCandidates(link);

    if (!link.isOfferer) {
      adoptTransceivers(link);
      await attachLocalTracks(link);
    }
    if (!isLive(link)) return;

    const answer = await whileLive(link, link.pc.createAnswer());
    if (answer === GONE) return;
    if (!answer.sdp) {
      options.onNotice?.('empty_local_answer_sdp');
      return;
    }
    if ((await whileLive(link, describe(link.pc, answer))) === GONE) return;
    send({ type: 'answer', to: from, sdp: link.pc.localDescription?.sdp ?? answer.sdp });
    await applyQuality(quality);
  };

  const accept = async (message: MeshMessage & { from: string }): Promise<void> => {
    if (stopped) return;
    if (message.type === 'offer') {
      await acceptOffer(message.from, message.sdp);
      return;
    }

    const link = links.get(message.from);
    if (!link) return;

    if (message.type === 'answer') {
      const applied = link.pc.setRemoteDescription({ type: 'answer', sdp: message.sdp });
      if ((await whileLive(link, applied)) === GONE) return;
      link.remoteReady = true;
      await drainCandidates(link);
      await applyQuality(quality);
      return;
    }

    if (message.candidate === null) return;
    await acceptCandidate(link, {
      candidate: message.candidate,
      sdpMid: message.sdpMid ?? undefined,
      sdpMLineIndex: message.sdpMLineIndex ?? undefined,
    });
  };

  const setLocalTrack = async (
    slot: string,
    track: WebRtcMediaStreamTrackLike | null
  ): Promise<void> => {
    if (stopped) return;
    localTracks.set(slot, track);
    const index = slots.findIndex((entry) => entry.name === slot);
    if (index < 0) return;

    await enqueueWrite(slot, async () => {
      for (const link of [...links.values()]) await writeSlot(link, slot, index);
    });
    await applyQuality(quality);
  };

  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    lanes.clear();
    for (const link of links.values()) link.pc.close();
    links.clear();
    peers.clear();
    samplers.clear();
    localTracks.clear();
    syncStatsTimer();
    emitPeers();
    options.onState?.('closed');
  };

  options.onState?.('connecting', 'signaling');

  return {
    addPeer,
    removePeer,
    accept,
    setLocalTrack,
    applyQuality,
    setIceServers: (servers: RTCIceServer[]): void => {
      iceServers = servers;
    },
    stop,
    getConnection: (peerId: string): WebRtcPeerConnectionLike | null =>
      links.get(peerId)?.pc ?? null,
    openDataChannel: (
      peerId: string,
      label: string,
      init?: WebRtcDataChannelInit,
    ): WebRtcDataChannelLike | null => {
      if (stopped) return null;
      const link = links.get(peerId);
      if (!link || typeof link.pc.createDataChannel !== 'function') return null;
      const channel = link.pc.createDataChannel(label, init);
      trackAppChannel(link, channel);
      return channel;
    },
    sendData: (peerId: string, data: MeshData): boolean =>
      !stopped && links.has(peerId) && lanes.send(peerId, data),
    broadcast: (data: MeshData): number => {
      if (stopped) return 0;
      let delivered = 0;
      for (const peerId of links.keys()) if (lanes.send(peerId, data)) delivered += 1;
      return delivered;
    },
    onData: lanes.subscribe,
    get peers(): MeshPeer[] {
      return [...peers.values()].map((peer) => ({ ...peer }));
    },
  };
}
