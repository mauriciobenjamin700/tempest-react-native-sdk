import { createPeerMesh } from '../peerMesh';
import type { WebRtcDataChannelInit, WebRtcDataChannelLike } from '../runtimeTypes';

const mockCreatedChannels: {
  label: string;
  init?: WebRtcDataChannelInit;
  channel: MockChannel;
}[] = [];
type MockChannel = WebRtcDataChannelLike & {
  emitMessage: (data: string) => void;
  emitOpen: () => void;
  readyState: string;
};

let mockChannelState = 'open';
let mockLastPc: {
  ondatachannel?: ((event: { channel: WebRtcDataChannelLike }) => void) | null;
} | null = null;

function mockMakeChannel(label: string, readyState = 'open'): MockChannel {
  const listeners = new Map<string, Set<(e: { data: string }) => void>>();
  const channel: MockChannel = {
    label,
    readyState,
    send: jest.fn(),
    close: jest.fn(),
    addEventListener: (type, listener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(listener as (e: { data: string }) => void);
    },
    removeEventListener: (type, listener) => {
      listeners.get(type)?.delete(listener as (e: { data: string }) => void);
    },
    onopen: null,
    onclose: null,
    onmessage: null,
    onerror: null,
    emitMessage: (data: string) => {
      for (const listener of listeners.get('message') ?? []) {
        listener({ data });
      }
      (channel.onmessage as ((e: { data: string }) => void) | null)?.({ data });
    },
    emitOpen: () => {
      channel.readyState = 'open';
      for (const listener of listeners.get('open') ?? []) listener({ data: '' });
    },
  };
  return channel;
}

jest.mock('react-native-webrtc', () => {
  class FakePeerConnection {
    connectionState = 'connected';
    localDescription = null;
    onicecandidate = null;
    ontrack = null;
    ondatachannel = null;
    onconnectionstatechange = null;
    onnegotiationneeded = null;
    constructor() {
      mockLastPc = this;
    }
    createOffer = async () => ({ type: 'offer', sdp: 'v=0\r\nm=audio 9\r\n' });
    createAnswer = async () => ({ type: 'answer', sdp: 'v=0\r\nm=audio 9\r\n' });
    setLocalDescription = async () => undefined;
    setRemoteDescription = async () => undefined;
    addIceCandidate = async () => undefined;
    addTransceiver = () => ({
      mid: '0',
      direction: 'sendrecv',
      sender: {
        replaceTrack: async () => undefined,
        getParameters: () => ({ encodings: [] }),
        setParameters: async () => undefined,
      },
    });
    getTransceivers = () => [];
    getStats = async () => new Map();
    createDataChannel = (label: string, init?: WebRtcDataChannelInit) => {
      const channel = mockMakeChannel(label, mockChannelState);
      mockCreatedChannels.push({ label, init, channel });
      return channel;
    };
    close = () => {
      this.connectionState = 'closed';
    };
  }
  class FakeMediaStream {
    id = 's1';
    getTracks = () => [];
    getAudioTracks = () => [];
    getVideoTracks = () => [];
    toURL = () => 'stream://s1';
  }
  return {
    RTCPeerConnection: FakePeerConnection,
    MediaStream: FakeMediaStream,
    mediaDevices: { getUserMedia: jest.fn(), enumerateDevices: jest.fn() },
    RTCView: () => null,
  };
});

describe('createPeerMesh data channels', () => {
  beforeEach(() => {
    mockCreatedChannels.length = 0;
    mockLastPc = null;
    mockChannelState = 'open';
  });

  it('negotiates a bootstrap SCTP channel on offer and keeps onDataMessage when consumer sets onmessage', async () => {
    const onDataChannel = jest.fn();
    const onDataMessage = jest.fn();
    const consumerHandler = jest.fn();

    const mesh = createPeerMesh({
      slots: [{ name: 'mic', kind: 'audio' }],
      send: jest.fn(),
      onDataChannel,
      onDataMessage,
    });

    await mesh.addPeer('peer-2', { offerer: true });
    expect(mockCreatedChannels[0]?.label).toBe('__tempest_bootstrap__');
    expect(mesh.openDataChannel('missing-peer', 'chat')).toBeNull();

    const outbound = mesh.openDataChannel('peer-2', 'chat', { ordered: true });
    expect(outbound).not.toBeNull();
    expect(mockCreatedChannels[1]?.label).toBe('chat');
    expect(mockCreatedChannels[1]?.init).toEqual({ ordered: true });

    outbound!.onmessage = consumerHandler as unknown as WebRtcDataChannelLike['onmessage'];
    mockCreatedChannels[1]?.channel.emitMessage('hello');
    expect(onDataMessage).toHaveBeenCalledWith('peer-2', 'chat', 'hello');
    expect(consumerHandler).toHaveBeenCalledWith({ data: 'hello' });

    const bootstrapInbound = mockMakeChannel('__tempest_bootstrap__');
    mockLastPc?.ondatachannel?.({ channel: bootstrapInbound });
    expect(onDataChannel).not.toHaveBeenCalled();

    const inbound = mockMakeChannel('control');
    mockLastPc?.ondatachannel?.({ channel: inbound });
    expect(onDataChannel).toHaveBeenCalledWith('peer-2', inbound);

    inbound.onmessage = consumerHandler as unknown as WebRtcDataChannelLike['onmessage'];
    inbound.emitMessage('ping');
    expect(onDataMessage).toHaveBeenCalledWith('peer-2', 'control', 'ping');

    mesh.stop();
    expect(mesh.openDataChannel('peer-2', 'chat')).toBeNull();
  });

  it('sends over the shared channel, queues until it opens and reports to onData', async () => {
    const onDataMessage = jest.fn();
    const onData = jest.fn();
    const mesh = createPeerMesh({
      slots: [{ name: 'mic', kind: 'audio' }],
      send: jest.fn(),
      onDataMessage,
    });
    mockChannelState = 'connecting';
    await mesh.addPeer('peer-2', { offerer: true });
    const shared = mockCreatedChannels[0]!.channel;

    expect(mesh.sendData('missing', 'x')).toBe(false);
    expect(mesh.sendData('peer-2', 'early')).toBe(true);
    expect(shared.send).not.toHaveBeenCalled();
    shared.emitOpen();
    expect(shared.send).toHaveBeenCalledWith('early');
    expect(mesh.sendData('peer-2', 'late')).toBe(true);
    expect(shared.send).toHaveBeenLastCalledWith('late');

    const unsubscribe = mesh.onData(onData);
    shared.emitMessage('hello');
    expect(onData).toHaveBeenCalledWith('peer-2', 'hello');
    expect(onDataMessage).not.toHaveBeenCalled();
    unsubscribe();
    shared.emitMessage('again');
    expect(onData).toHaveBeenCalledTimes(1);
  });

  it('adopts the offerer channel on the answering side and flushes what was queued', async () => {
    const onDataChannel = jest.fn();
    const mesh = createPeerMesh({
      slots: [{ name: 'mic', kind: 'audio' }],
      send: jest.fn(),
      onDataChannel,
    });
    await mesh.accept({ type: 'offer', to: 'me', from: 'peer-3', sdp: 'v=0\r\nm=audio 9\r\n' });
    expect(mesh.sendData('peer-3', 'queued')).toBe(true);

    const inbound = mockMakeChannel('__tempest_bootstrap__');
    mockLastPc?.ondatachannel?.({ channel: inbound });
    expect(onDataChannel).not.toHaveBeenCalled();
    expect(inbound.send).toHaveBeenCalledWith('queued');
  });

  it('broadcasts to every peer and closes the channels of a removed peer', async () => {
    const mesh = createPeerMesh({ slots: [{ name: 'mic', kind: 'audio' }], send: jest.fn() });
    await mesh.addPeer('peer-2', { offerer: true });
    const sharedA = mockCreatedChannels[0]!.channel;
    await mesh.addPeer('peer-3', { offerer: true });
    const sharedB = mockCreatedChannels[1]!.channel;
    const chat = mesh.openDataChannel('peer-2', 'chat');

    expect(mesh.broadcast('all')).toBe(2);
    expect(sharedA.send).toHaveBeenCalledWith('all');
    expect(sharedB.send).toHaveBeenCalledWith('all');

    mesh.removePeer('peer-2');
    expect(sharedA.close).toHaveBeenCalled();
    expect(chat!.close).toHaveBeenCalled();
    expect(sharedB.close).not.toHaveBeenCalled();
    expect(mesh.sendData('peer-2', 'gone')).toBe(false);
    expect(mesh.broadcast('rest')).toBe(1);

    mesh.stop();
    expect(sharedB.close).toHaveBeenCalled();
    expect(mesh.broadcast('none')).toBe(0);
  });
});
