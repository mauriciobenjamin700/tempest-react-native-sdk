import { createPeerMesh } from '../peerMesh';
import type { WebRtcDataChannelInit, WebRtcDataChannelLike } from '../runtimeTypes';

const mockCreatedChannels: { label: string; init?: WebRtcDataChannelInit; channel: WebRtcDataChannelLike }[] = [];
let mockLastPc: {
  ondatachannel?: ((event: { channel: WebRtcDataChannelLike }) => void) | null;
} | null = null;

function mockMakeChannel(label: string): WebRtcDataChannelLike {
  return {
    label,
    readyState: 'open',
    send: jest.fn(),
    close: jest.fn(),
    onopen: null,
    onclose: null,
    onmessage: null,
    onerror: null,
  };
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
    addTransceiver = () => ({ mid: '0', direction: 'sendrecv', sender: { replaceTrack: async () => undefined, getParameters: () => ({ encodings: [] }), setParameters: async () => undefined } });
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

  it('opens an outbound data channel and forwards inbound messages', async () => {
    const onDataChannel = jest.fn();
    const onDataMessage = jest.fn();

    const mesh = createPeerMesh({
      slots: [{ name: 'mic', kind: 'audio' }],
      send: jest.fn(),
      onDataChannel,
      onDataMessage,
    });

    await mesh.addPeer('peer-2', { offerer: true });
    expect(mesh.openDataChannel('missing-peer', 'chat')).toBeNull();

    const outbound = mesh.openDataChannel('peer-2', 'chat', { ordered: true });
    expect(outbound).not.toBeNull();
    expect(mockCreatedChannels[0]?.label).toBe('chat');
    expect(mockCreatedChannels[0]?.init).toEqual({ ordered: true });

    (outbound?.onmessage as ((e: { data: string }) => void) | null)?.({ data: 'hello' });
    expect(onDataMessage).toHaveBeenCalledWith('peer-2', 'chat', 'hello');

    const inbound = mockMakeChannel('control');
    mockLastPc?.ondatachannel?.({ channel: inbound });
    expect(onDataChannel).toHaveBeenCalledWith('peer-2', inbound);

    (inbound.onmessage as ((e: { data: string }) => void) | null)?.({ data: 'ping' });
    expect(onDataMessage).toHaveBeenCalledWith('peer-2', 'control', 'ping');

    mesh.stop();
    expect(mesh.openDataChannel('peer-2', 'chat')).toBeNull();
  });
});
