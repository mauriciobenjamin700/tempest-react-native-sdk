import { FakeStream, FakeTrack, fakeWebRtc, type FakePeerConnection } from '../__testUtils__/fakeWebRtc';
import type { MeshMessage, MeshPeer, MeshState, PeerMeshOptions } from '../meshTypes';
import { createPeerMesh, type PeerMesh } from '../peerMesh';

jest.mock('react-native-webrtc', () => require('../__testUtils__/fakeWebRtc').fakeWebRtc);

const SLOTS = [
  { name: 'mic', kind: 'audio' },
  { name: 'cam', kind: 'video' },
] as const;

interface Side {
  mesh: PeerMesh;
  outbox: MeshMessage[];
  peers: MeshPeer[][];
  states: [MeshState, string | undefined][];
  notices: string[];
}

/**
 * Build a mesh that records everything it emits.
 *
 * @param extra - Options merged over the defaults.
 * @returns The mesh and its recordings.
 */
function side(extra: Partial<PeerMeshOptions> = {}): Side {
  const recorded: Omit<Side, 'mesh'> = { outbox: [], peers: [], states: [], notices: [] };
  const mesh = createPeerMesh({
    slots: SLOTS,
    send: (message) => recorded.outbox.push(message),
    onPeers: (peers) => recorded.peers.push(peers),
    onState: (state, detail) => recorded.states.push([state, detail]),
    onNotice: (reason) => recorded.notices.push(reason),
    ...extra,
  });
  return { mesh, ...recorded };
}

/**
 * Deliver every queued message between two sides until both outboxes are empty.
 *
 * @param a - First side, known to its peer as `a`.
 * @param b - Second side, known to its peer as `b`.
 */
async function pump(a: Side, b: Side): Promise<void> {
  while (a.outbox.length > 0 || b.outbox.length > 0) {
    for (const message of a.outbox.splice(0)) await b.mesh.accept({ ...message, from: 'a' });
    for (const message of b.outbox.splice(0)) await a.mesh.accept({ ...message, from: 'b' });
  }
}

/**
 * The fake connection a mesh opened for a peer.
 *
 * @param mesh - The mesh.
 * @param peerId - The peer.
 * @returns The connection.
 */
function connectionOf(mesh: PeerMesh, peerId: string): FakePeerConnection {
  return mesh.getConnection(peerId) as unknown as FakePeerConnection;
}

beforeEach(() => {
  fakeWebRtc.reset();
});

describe('createPeerMesh', () => {
  it('starts in signaling and reports connected-alone after the last peer leaves', async () => {
    const a = side();
    expect(a.states).toEqual([['connecting', 'signaling']]);
    await a.mesh.addPeer('b', { offerer: true });
    a.mesh.removePeer('b');
    expect(a.states.at(-1)).toEqual(['connected', 'alone']);
  });

  it('negotiates offer and answer with the slots allocated in order', async () => {
    const a = side();
    const b = side();
    await a.mesh.addPeer('b', { offerer: true });

    const offerer = connectionOf(a.mesh, 'b');
    expect(offerer.configuration).toEqual({
      iceServers: [],
      bundlePolicy: 'max-bundle',
      rtcpMuxPolicy: 'require',
    });
    expect(offerer.transceivers.map((t) => t.kind)).toEqual(['audio', 'video']);
    expect(a.outbox[0]).toMatchObject({ type: 'offer', to: 'b' });

    await pump(a, b);

    const answerer = connectionOf(b.mesh, 'a');
    expect(answerer.transceivers.map((t) => [t.mid, t.direction])).toEqual([
      ['0', 'sendrecv'],
      ['1', 'sendrecv'],
    ]);
    expect(offerer.remoteDescription?.type).toBe('answer');
    expect(b.mesh.peers.map((peer) => peer.peerId)).toEqual(['a']);
  });

  it('queues candidates that beat the remote description and drains them after', async () => {
    const a = side();
    const b = side();
    await a.mesh.addPeer('b', { offerer: true });
    const offerer = connectionOf(a.mesh, 'b');
    const early = { candidate: 'candidate:early', sdpMid: '0', sdpMLineIndex: 0 };

    await a.mesh.accept({ type: 'ice', to: 'a', from: 'b', ...early });
    expect(offerer.candidates).toEqual([]);

    offerer.emitCandidate({ candidate: 'candidate:1', sdpMid: '0', sdpMLineIndex: 0 });
    offerer.emitCandidate(null);
    expect(a.outbox.slice(1)).toEqual([
      { type: 'ice', to: 'b', candidate: 'candidate:1', sdpMid: '0', sdpMLineIndex: 0 },
      { type: 'ice', to: 'b', candidate: null, sdpMid: null, sdpMLineIndex: null },
    ]);

    await pump(a, b);
    expect(offerer.candidates).toEqual([early]);
    expect(connectionOf(b.mesh, 'a').candidates).toEqual([
      { candidate: 'candidate:1', sdpMid: '0', sdpMLineIndex: 0 },
    ]);

    await a.mesh.accept({ type: 'ice', to: 'a', from: 'b', ...early, candidate: 'candidate:2' });
    expect(offerer.candidates.map((candidate) => candidate.candidate)).toEqual([
      'candidate:early',
      'candidate:2',
    ]);
  });

  it('routes inbound tracks to slots by mid and clears them when they end', async () => {
    const a = side();
    const b = side();
    await a.mesh.addPeer('b', { offerer: true });
    await pump(a, b);

    const named = new FakeStream([]);
    const cam = new FakeTrack('video');
    connectionOf(b.mesh, 'a').emitTrack(1, cam, [named]);
    expect(b.mesh.peers[0]?.streams.cam).toBe(named);

    const mic = new FakeTrack('audio');
    connectionOf(b.mesh, 'a').emitTrack(0, mic);
    const wrapped = b.mesh.peers[0]?.streams.mic as FakeStream;
    expect(wrapped).toBeInstanceOf(FakeStream);
    expect(wrapped.getTracks()).toEqual([mic]);

    cam.end();
    expect(b.mesh.peers[0]?.streams.cam).toBeNull();
  });

  it('publishes local tracks on every link and retracts with null, without renegotiating', async () => {
    const a = side();
    const b = side();
    const mic = new FakeTrack('audio');
    await a.mesh.setLocalTrack('mic', mic);
    await a.mesh.addPeer('b', { offerer: true });
    await pump(a, b);

    const sender = connectionOf(a.mesh, 'b').transceivers[0]!.sender;
    expect(sender.track).toBe(mic);
    expect(connectionOf(b.mesh, 'a').transceivers[0]!.sender.track).toBeNull();

    await a.mesh.setLocalTrack('mic', null);
    expect(sender.track).toBeNull();
    expect(a.outbox).toEqual([]);
  });

  it('applies quality caps to the senders', async () => {
    const a = side({ quality: { audio: { mic: 32_000 }, video: { cam: 800 }, maxFramerate: 24 } });
    const b = side();
    await a.mesh.addPeer('b', { offerer: true });
    await pump(a, b);

    const [micSender, camSender] = connectionOf(a.mesh, 'b').transceivers.map((t) => t.sender);
    expect(micSender!.parameters.encodings).toEqual([{ maxBitrate: 32_000 }]);
    expect(camSender!.parameters.encodings).toEqual([{ maxBitrate: 800_000, maxFramerate: 24 }]);
  });

  it('removes a peer whose connection failed and reports connected once one connects', async () => {
    const a = side();
    const b = side();
    await a.mesh.addPeer('b', { offerer: true });
    await pump(a, b);

    connectionOf(a.mesh, 'b').setState('connected');
    expect(a.states.at(-1)).toEqual(['connected', undefined]);
    expect(a.peers.at(-1)?.[0]?.connection).toBe('connected');

    const pc = connectionOf(a.mesh, 'b');
    pc.setState('failed');
    expect(pc.closed).toBe(true);
    expect(a.mesh.peers).toEqual([]);
  });

  it('refuses offers the gate rejects', async () => {
    const a = side();
    const b = side({ acceptPeer: (peerId) => peerId !== 'a' });
    await a.mesh.addPeer('b', { offerer: true });
    await pump(a, b);
    expect(b.notices).toEqual(['offer_refused']);
    expect(b.mesh.peers).toEqual([]);
    expect(fakeWebRtc.connections).toHaveLength(1);
  });

  it('hands every offer and answer to the setLocalDescription seam', async () => {
    const seen: string[] = [];
    const a = side({
      setLocalDescription: async (connection, description) => {
        seen.push(description.type);
        await connection.setLocalDescription({ ...description, sdp: `${description.sdp}\r\ntuned` });
      },
    });
    const b = side();
    await a.mesh.addPeer('b', { offerer: true });
    expect(seen).toEqual(['offer']);
    expect(a.outbox[0]).toMatchObject({ type: 'offer' });
    expect((a.outbox[0] as { sdp: string }).sdp).toMatch(/tuned$/);
    await pump(a, b);
  });

  it('measures connected links on one timer when asked', async () => {
    jest.useFakeTimers();
    try {
      const onStats = jest.fn();
      const a = side({ stats: { intervalMs: 1000, onStats } });
      const b = side();
      await a.mesh.addPeer('b', { offerer: true });
      await pump(a, b);
      connectionOf(a.mesh, 'b').setState('connected');
      await jest.advanceTimersByTimeAsync(1000);
      expect(onStats).toHaveBeenCalledWith('b', expect.objectContaining({ rttMs: 50 }));
      expect(a.mesh.peers[0]?.stats?.rttMs).toBe(50);
      a.mesh.stop();
    } finally {
      jest.useRealTimers();
    }
  });

  it('stops for good: closes links, reports closed and ignores later offers', async () => {
    const a = side();
    const b = side();
    await a.mesh.addPeer('b', { offerer: true });
    await pump(a, b);
    const pc = connectionOf(b.mesh, 'a');

    b.mesh.stop();
    b.mesh.stop();
    expect(pc.closed).toBe(true);
    expect(b.states.filter(([state]) => state === 'closed')).toHaveLength(1);

    await b.mesh.accept({ type: 'offer', to: 'b', from: 'c', sdp: 'v=0 offer\r\nm=audio 9' });
    await b.mesh.addPeer('d', { offerer: true });
    expect(b.mesh.peers).toEqual([]);
    expect(b.outbox).toEqual([]);
    expect(b.mesh.getConnection('a')).toBeNull();
  });
});

describe('createPeerMesh aggregate state', () => {
  it('reports reconnecting while a link is disconnected and connected once it recovers', async () => {
    const a = side();
    await a.mesh.addPeer('b', { offerer: true });
    const pc = connectionOf(a.mesh, 'b');
    pc.setState('connected');
    pc.setState('disconnected');
    expect(a.states.at(-1)).toEqual(['reconnecting', 'ice_disconnected']);
    pc.setState('connected');
    expect(a.states.at(-1)).toEqual(['connected', undefined]);
  });

  it('stays connected while another link is up', async () => {
    const a = side();
    await a.mesh.addPeer('b', { offerer: true });
    await a.mesh.addPeer('c', { offerer: true });
    connectionOf(a.mesh, 'b').setState('connected');
    connectionOf(a.mesh, 'c').setState('connected');
    connectionOf(a.mesh, 'c').setState('disconnected');
    expect(a.states.at(-1)).toEqual(['connected', undefined]);
  });

  it('reports failed with the peer id when the last link fails, and notices it', async () => {
    const a = side();
    await a.mesh.addPeer('b', { offerer: true });
    connectionOf(a.mesh, 'b').setState('connected');
    connectionOf(a.mesh, 'b').setState('failed');
    expect(a.mesh.peers).toEqual([]);
    expect(a.states.at(-1)).toEqual(['failed', 'b']);
    expect(a.notices).toContain('link_failed');
  });

  it('notices a failed link but stays connected when others are up', async () => {
    const a = side();
    await a.mesh.addPeer('b', { offerer: true });
    await a.mesh.addPeer('c', { offerer: true });
    connectionOf(a.mesh, 'b').setState('connected');
    connectionOf(a.mesh, 'c').setState('connected');
    connectionOf(a.mesh, 'c').setState('failed');
    expect(a.states.at(-1)).toEqual(['connected', undefined]);
    expect(a.notices).toContain('link_failed');
  });

  it('does not report failed when a link closes or is removed on purpose', async () => {
    const a = side();
    await a.mesh.addPeer('b', { offerer: true });
    connectionOf(a.mesh, 'b').setState('connected');
    connectionOf(a.mesh, 'b').setState('closed');
    expect(a.states.at(-1)).toEqual(['connected', 'alone']);
    expect(a.notices).not.toContain('link_failed');
  });
});
