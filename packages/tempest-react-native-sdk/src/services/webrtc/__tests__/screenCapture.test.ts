import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useScreenCapture } from '../../../shared/hooks/useScreenCapture';
import { FakeStream, FakeTrack, fakeWebRtc } from '../__testUtils__/fakeWebRtc';
import { classifyMediaError } from '../capture';
import {
  getDisplayMedia,
  isScreenCaptureSupported,
  ScreenCaptureUnavailableError,
} from '../screenCapture';

jest.mock('react-native-webrtc', () => require('../__testUtils__/fakeWebRtc').fakeWebRtc);

beforeEach(() => {
  fakeWebRtc.reset();
});

describe('screenCapture', () => {
  it('reports support and forwards constraints to mediaDevices.getDisplayMedia', async () => {
    expect(isScreenCaptureSupported()).toBe(true);
    const stream = await getDisplayMedia({
      android: { createConfigForDefaultDisplay: true, resolutionScale: 0.75 },
    });

    expect(fakeWebRtc.displayMediaCalls).toEqual([
      { android: { createConfigForDefaultDisplay: true, resolutionScale: 0.75 } },
    ]);
    expect(stream.getVideoTracks()).toHaveLength(1);
  });

  it('throws ScreenCaptureUnavailableError when the runtime lacks getDisplayMedia', async () => {
    const original = fakeWebRtc.mediaDevices.getDisplayMedia;
    (fakeWebRtc.mediaDevices as { getDisplayMedia?: unknown }).getDisplayMedia = undefined;
    try {
      expect(isScreenCaptureSupported()).toBe(false);
      await expect(getDisplayMedia()).rejects.toBeInstanceOf(ScreenCaptureUnavailableError);
    } finally {
      fakeWebRtc.mediaDevices.getDisplayMedia = original;
    }
  });

  it('classifies ScreenCaptureUnavailableError as unsupported for screen', () => {
    expect(classifyMediaError(new ScreenCaptureUnavailableError(), 'screen')).toEqual({
      kind: 'unsupported',
      message: 'Screen capture is unavailable in this build.',
    });
  });
});

describe('useScreenCapture', () => {
  it('starts sharing, tracks audio, and stops the stream on stop()', async () => {
    const audioStream = new FakeStream([new FakeTrack('video'), new FakeTrack('audio')]);
    fakeWebRtc.displayMediaImpl = async () => audioStream;

    const { result } = await renderHook(() => useScreenCapture());
    expect(result.current.status).toBe('idle');
    expect(result.current.supported).toBe(true);

    await act(async () => {
      result.current.start();
    });

    await waitFor(() => expect(result.current.status).toBe('sharing'));
    expect(result.current.stream).toBe(audioStream);
    expect(result.current.hasAudio).toBe(true);

    await act(async () => {
      result.current.stop();
    });
    expect(result.current.status).toBe('idle');
    expect(result.current.stream).toBeNull();
    expect(result.current.hasAudio).toBe(false);
    expect(audioStream.getTracks().every((track) => track.readyState === 'ended')).toBe(true);
  });

  it('returns to idle and invokes onEnded when the video track ends externally', async () => {
    const videoTrack = new FakeTrack('video');
    const stream = new FakeStream([videoTrack]);
    fakeWebRtc.displayMediaImpl = async () => stream;
    const onEnded = jest.fn();

    const { result } = await renderHook(() => useScreenCapture({ onEnded }));
    await act(async () => {
      result.current.start();
    });
    await waitFor(() => expect(result.current.status).toBe('sharing'));

    await act(async () => {
      videoTrack.end();
    });
    expect(result.current.status).toBe('idle');
    expect(result.current.stream).toBeNull();
    expect(onEnded).toHaveBeenCalledTimes(1);
  });

  it('treats NotAllowedError as cancellation instead of an error', async () => {
    const onCancelled = jest.fn();
    const cancelReason = { name: 'NotAllowedError', message: 'User dismissed prompt.' };
    fakeWebRtc.displayMediaError = cancelReason;

    const { result } = await renderHook(() => useScreenCapture({ onCancelled }));
    await act(async () => {
      result.current.start();
    });
    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(result.current.error).toBeNull();
    expect(onCancelled).toHaveBeenCalledWith(cancelReason);
  });

  it('exposes a classified error with custom message override on failure', async () => {
    fakeWebRtc.displayMediaError = { name: 'SecurityError', message: 'Blocked.' };
    const { result } = await renderHook(() =>
      useScreenCapture({ messages: { 'permission-denied': 'Compartilhamento bloqueado.' } })
    );

    await act(async () => {
      result.current.start();
    });
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toEqual({
      kind: 'permission-denied',
      message: 'Compartilhamento bloqueado.',
    });
  });

  it('stops a late-resolving stream when stopped before getDisplayMedia settles', async () => {
    let resolveCapture: (stream: FakeStream) => void = () => undefined;
    fakeWebRtc.displayMediaImpl = () =>
      new Promise<FakeStream>((resolve) => {
        resolveCapture = resolve;
      });
    const lateStream = new FakeStream([new FakeTrack('video')]);

    const { result } = await renderHook(() => useScreenCapture());
    await act(async () => {
      result.current.start();
    });
    expect(result.current.status).toBe('requesting');
    await act(async () => {
      result.current.stop();
    });

    await act(async () => {
      resolveCapture(lateStream);
    });

    expect(lateStream.getTracks()[0].readyState).toBe('ended');
    expect(result.current.status).toBe('idle');
    expect(result.current.stream).toBeNull();
  });
});
