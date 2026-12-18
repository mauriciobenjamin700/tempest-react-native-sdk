import { act, renderHook, waitFor } from '@testing-library/react-native';

import { fakeWebRtc } from '../../../services/webrtc/__testUtils__/fakeWebRtc';
import { useUserMedia } from '../useUserMedia';

jest.mock('react-native-webrtc', () =>
  require('../../../services/webrtc/__testUtils__/fakeWebRtc').fakeWebRtc
);

beforeEach(() => {
  fakeWebRtc.reset();
});

describe('useUserMedia', () => {
  it('acquires the front camera and microphone by default and stops them on unmount', async () => {
    const { result, unmount } = await renderHook(() => useUserMedia());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(fakeWebRtc.userMediaCalls).toEqual([{ audio: true, video: { facingMode: 'user' } }]);
    const stream = result.current.stream!;
    expect(stream.getTracks()).toHaveLength(2);

    await unmount();
    expect(stream.getTracks().every((track) => track.readyState === 'ended')).toBe(true);
  });

  it('stays idle without prompting while disabled, and releases on disable', async () => {
    const { result, rerender } = await renderHook(
      ({ enabled }: { enabled: boolean }) => useUserMedia({ enabled }),
      { initialProps: { enabled: false } }
    );
    expect(result.current.status).toBe('idle');
    expect(fakeWebRtc.userMediaCalls).toEqual([]);

    await rerender({ enabled: true });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    const stream = result.current.stream!;

    await rerender({ enabled: false });
    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(result.current.stream).toBeNull();
    expect(stream.getTracks().every((track) => track.readyState === 'ended')).toBe(true);
  });

  it('classifies a refused permission, applies message overrides and retries', async () => {
    fakeWebRtc.userMediaError = { name: 'SecurityError', message: 'Permission denied.' };
    const { result } = await renderHook(() =>
      useUserMedia({
        constraints: { audio: true },
        messages: { 'permission-denied': 'Permita o microfone.' },
      })
    );
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toEqual({ kind: 'permission-denied', message: 'Permita o microfone.' });

    fakeWebRtc.userMediaError = null;
    await act(async () => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.error).toBeNull();
    expect(fakeWebRtc.userMediaCalls).toHaveLength(2);
  });
});
