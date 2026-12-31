import { enumerateMediaDevices, getUserMedia, stopMediaStream } from '../capture';
import { getDisplayMedia, isScreenCaptureSupported } from '../screenCapture';
import { resolveDegradation, scaleForRoom } from '../meshQuality';
import { tuneOpus } from '../opusSdp';
import { createPeerMesh } from '../peerMesh';
import { isWebRtcAvailable, WebRtcUnavailableError } from '../runtime';

jest.mock('react-native-webrtc', () => {
  throw new Error("Cannot find module 'react-native-webrtc'");
});

describe('/webrtc without react-native-webrtc', () => {
  it('keeps the pure helpers working', () => {
    expect(isWebRtcAvailable()).toBe(false);
    expect(scaleForRoom({ video: { cam: 1000 } }, 1)).toEqual({ video: { cam: 1000 } });
    expect(resolveDegradation({}, {})).toBeUndefined();
    expect(typeof tuneOpus('v=0', { stereo: true })).toBe('string');
    expect(() => stopMediaStream(null)).not.toThrow();
  });

  it('creates a mesh but throws the typed error once it needs a connection', async () => {
    const states: string[] = [];
    const mesh = createPeerMesh({ slots: [], send: jest.fn(), onState: (state) => states.push(state) });
    expect(states).toEqual(['connecting']);
    await expect(mesh.addPeer('b', { offerer: true })).rejects.toBeInstanceOf(WebRtcUnavailableError);
    await expect(
      mesh.accept({ type: 'offer', to: 'a', from: 'b', sdp: 'v=0' })
    ).rejects.toThrow(/npx expo install react-native-webrtc/);
  });

  it('rejects capture with the typed error', async () => {
    expect(isScreenCaptureSupported()).toBe(false);
    await expect(getUserMedia({ audio: true })).rejects.toBeInstanceOf(WebRtcUnavailableError);
    await expect(getDisplayMedia()).rejects.toBeInstanceOf(WebRtcUnavailableError);
    await expect(enumerateMediaDevices()).rejects.toBeInstanceOf(WebRtcUnavailableError);
  });
});
