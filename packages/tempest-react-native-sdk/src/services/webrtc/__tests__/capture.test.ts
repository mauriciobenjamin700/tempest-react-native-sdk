import { fakeWebRtc } from '../__testUtils__/fakeWebRtc';
import {
  classifyMediaError,
  enumerateMediaDevices,
  getUserMedia,
  stopMediaStream,
} from '../capture';
import { WebRtcUnavailableError } from '../runtime';

jest.mock('react-native-webrtc', () => require('../__testUtils__/fakeWebRtc').fakeWebRtc);

beforeEach(() => {
  fakeWebRtc.reset();
});

describe('capture', () => {
  it('opens the devices through mediaDevices and stops every track', async () => {
    const stream = await getUserMedia({ audio: true, video: { facingMode: 'user' } });
    expect(fakeWebRtc.userMediaCalls).toEqual([{ audio: true, video: { facingMode: 'user' } }]);
    expect(stream.getAudioTracks()).toHaveLength(1);
    expect(stream.getVideoTracks()).toHaveLength(1);
    expect(stream.toURL()).toBe(`stream:${stream.id}`);

    stopMediaStream(stream);
    expect(stream.getTracks().every((track) => track.readyState === 'ended')).toBe(true);
    expect(() => stopMediaStream(null)).not.toThrow();
  });

  it('lists the capture devices', async () => {
    await expect(enumerateMediaDevices()).resolves.toEqual([
      expect.objectContaining({ deviceId: 'cam-front', kind: 'videoinput', facing: 'front' }),
      expect.objectContaining({ deviceId: 'mic', kind: 'audioinput' }),
    ]);
  });

  it('classifies the library rejections into stable kinds', () => {
    expect(classifyMediaError({ name: 'SecurityError', message: 'Permission denied.' })).toEqual({
      kind: 'permission-denied',
      message: 'Camera permission denied. Enable access in the system settings.',
    });
    expect(classifyMediaError({ name: 'NotFoundError' }, 'microphone').kind).toBe('not-found');
    expect(classifyMediaError({ name: 'NotReadableError' }).kind).toBe('in-use');
    expect(classifyMediaError(new WebRtcUnavailableError('missing')).kind).toBe('unsupported');
    expect(classifyMediaError(new TypeError('audio and/or video is required'))).toEqual({
      kind: 'unknown',
      message: 'audio and/or video is required',
    });
    expect(classifyMediaError(42, 'microphone').message).toBe(
      'Unexpected error while accessing the microphone.'
    );
  });
});
