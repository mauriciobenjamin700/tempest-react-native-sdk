import { createPeerMesh } from '../peerMesh';
import type { WebRtcDataChannelInit, WebRtcDataChannelLike } from '../runtimeTypes';

const mockCreatedChannels: {
  label: string;
  init?: WebRtcDataChannelInit;
  channel: WebRtcDataChannelLike & { emitMessage: (data: string) => void };
}[] = [];
let mockLastPc: {
  ondatachannel?: ((event: { channel: WebRtcDataChannelLike }) => void) | null;
} | null = null;

function mockMakeChannel(
  label: string,
): WebRtcDataChannelLike & { emitMessage: (data: string) => void } {
  const listeners = new Map<string, Set<(e: { data: string }) => void>>();
  const channel: WebRtcDataChannelLike & { emitMessage: (data: string) => void } = {
    label,
    readyState: 'open',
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
      const channel = mockMakeChannel(label);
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
});
