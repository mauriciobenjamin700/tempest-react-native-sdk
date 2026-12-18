import type * as RealWebRtc from 'react-native-webrtc';
import type RealIceCandidateEvent from 'react-native-webrtc/lib/typescript/RTCIceCandidateEvent';
import type RealTrackEvent from 'react-native-webrtc/lib/typescript/RTCTrackEvent';

import type {
  WebRtcEventHandler,
  WebRtcIceCandidateEventLike,
  WebRtcMediaDevicesLike,
  WebRtcMediaStreamLike,
  WebRtcMediaStreamTrackLike,
  WebRtcPeerConnectionLike,
  WebRtcTrackEventLike,
} from '../runtimeTypes';

type RuntimeModule = typeof import('../runtime');

type RealConnection = InstanceType<typeof RealWebRtc.RTCPeerConnection>;
type RealStream = InstanceType<typeof RealWebRtc.MediaStream>;
type RealTrack = InstanceType<typeof RealWebRtc.MediaStreamTrack>;
type Fits<A, B> = A extends B ? true : false;
const connectionFits: Fits<RealConnection, WebRtcPeerConnectionLike> = true;
const streamFits: Fits<RealStream, WebRtcMediaStreamLike> = true;
const trackFits: Fits<RealTrack, WebRtcMediaStreamTrackLike> = true;
const devicesFits: Fits<typeof RealWebRtc.mediaDevices, WebRtcMediaDevicesLike> = true;
const trackEventFits: Fits<RealTrackEvent<'track'>, WebRtcTrackEventLike> = true;
const iceEventFits: Fits<RealIceCandidateEvent<'icecandidate'>, WebRtcIceCandidateEventLike> = true;
const handlerFits: Fits<RealConnection['ontrack'], WebRtcEventHandler> = true;

/**
 * Load a fresh copy of the runtime module with `react-native-webrtc` replaced.
 *
 * @param factory - What the require returns, or throws.
 * @returns The runtime module.
 */
function freshRuntime(factory: () => unknown): RuntimeModule {
  jest.resetModules();
  jest.doMock('react-native-webrtc', factory);
  return require('../runtime') as RuntimeModule;
}

afterEach(() => {
  jest.dontMock('react-native-webrtc');
});

describe('react-native-webrtc loader', () => {
  it('declares structural types the real package satisfies', () => {
    expect([
      connectionFits,
      streamFits,
      trackFits,
      devicesFits,
      trackEventFits,
      iceEventFits,
      handlerFits,
    ]).toEqual([true, true, true, true, true, true, true]);
  });

  it('turns a missing package into WebRtcUnavailableError naming every fix', () => {
    const runtime = freshRuntime(() => {
      throw new Error("Cannot find module 'react-native-webrtc'");
    });
    expect(runtime.isWebRtcAvailable()).toBe(false);
    expect(() => runtime.webRtcRuntime()).toThrow(runtime.WebRtcUnavailableError);
    try {
      runtime.webRtcRuntime();
    } catch (error) {
      expect((error as Error).name).toBe('WebRtcUnavailableError');
      expect((error as Error).message).toMatch(
        /npx expo install react-native-webrtc @config-plugins\/react-native-webrtc/
      );
      expect((error as Error).message).toMatch(/"plugins" of app\.json/);
      expect((error as Error).message).toMatch(/development build/);
      expect(((error as Error).cause as Error).message).toMatch(/Cannot find module/);
    }
  });

  it('reports a package without its native module (Expo Go) the same way', () => {
    const runtime = freshRuntime(() => {
      throw new TypeError("Cannot read property 'getUserMedia' of undefined");
    });
    expect(() => runtime.webRtcRuntime()).toThrow(/Expo Go does not include its native module/);
  });

  it('rejects a module that does not look like the binding', () => {
    const runtime = freshRuntime(() => ({ version: '1.0.0' }));
    expect(() => runtime.webRtcRuntime()).toThrow(/does not expose RTCPeerConnection and mediaDevices/);
  });

  it('loads and caches the binding when present, without caching a failure', () => {
    let installed = false;
    const fake = { RTCPeerConnection: class {}, mediaDevices: { getUserMedia: jest.fn() } };
    const factory = jest.fn(() => {
      if (!installed) throw new Error('missing');
      return fake;
    });
    const runtime = freshRuntime(factory);
    expect(runtime.isWebRtcAvailable()).toBe(false);
    installed = true;
    expect(runtime.isWebRtcAvailable()).toBe(true);
    expect(runtime.webRtcRuntime()).toBe(fake);
    expect(factory).toHaveBeenCalledTimes(2);
  });
});
