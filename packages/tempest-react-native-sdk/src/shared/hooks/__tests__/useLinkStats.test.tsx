import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import type { WebRtcStatsSource } from '../../../services/webrtc/types';
import { useLinkStats } from '../useLinkStats';

function fakeConnection(bytes: () => number) {
  let state = 'connected';
  const getStats = jest.fn(async () => {
    const map = new Map<string, unknown>();
    map.set('out', {
      type: 'outbound-rtp',
      kind: 'video',
      bytesSent: bytes(),
      frameWidth: 1280,
      frameHeight: 720,
      framesPerSecond: 30,
    });
    return map;
  });
  const connection: WebRtcStatsSource = {
    getStats,
    get connectionState() {
      return state;
    },
  };
  return {
    connection,
    getStats,
    setState: (next: string) => {
      state = next;
    },
  };
}

async function tick(ms: number): Promise<void> {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

let appStateListener: ((state: AppStateStatus) => void) | undefined;

beforeEach(() => {
  jest.useFakeTimers();
  appStateListener = undefined;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    appStateListener = listener as (state: AppStateStatus) => void;
    return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('useLinkStats', () => {
  test('samples on the interval and reports the delta', async () => {
    let sent = 0;
    const { connection } = fakeConnection(() => sent);
    const { result } = await renderHook(() => useLinkStats(connection, { intervalMs: 1000 }));
    expect(result.current).toBeNull();
    await tick(1000);
    expect(result.current).toMatchObject({ kbps: 0, width: 1280, height: 720, fps: 30 });
    sent = 125_000;
    await tick(1000);
    expect(result.current?.kbps).toBe(1000);
  });

  test('does not sample a connection that is not connected', async () => {
    const { connection, getStats, setState } = fakeConnection(() => 0);
    setState('connecting');
    await renderHook(() => useLinkStats(connection, { intervalMs: 1000 }));
    await tick(3000);
    expect(getStats).not.toHaveBeenCalled();
  });

  test('pauses while the app is in the background and resumes in the foreground', async () => {
    const { connection, getStats } = fakeConnection(() => 0);
    await renderHook(() => useLinkStats(connection, { intervalMs: 1000 }));
    await act(async () => appStateListener?.('background'));
    await tick(3000);
    expect(getStats).not.toHaveBeenCalled();
    await act(async () => appStateListener?.('active'));
    await tick(1000);
    expect(getStats).toHaveBeenCalledTimes(1);
  });

  test('keeps sampling in the background when pauseWhenHidden is false', async () => {
    const { connection, getStats } = fakeConnection(() => 0);
    await renderHook(() =>
      useLinkStats(connection, { intervalMs: 1000, pauseWhenHidden: false })
    );
    await act(async () => appStateListener?.('background'));
    await tick(2000);
    expect(getStats).toHaveBeenCalledTimes(2);
  });
});
