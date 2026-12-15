import { act, renderHook } from '@testing-library/react-native';

import {
  createAudioPlayer,
  formatDuration,
  meteringToLevel,
  playAudio,
  requestMicrophoneAccess,
  stopAudio,
} from '@/services/audio';
import { useAudio, useMicrophone } from '@/shared/hooks';

type Listener = (status: { didJustFinish: boolean }) => void;

interface FakePlayer {
  volume: number;
  loop: boolean;
  listeners: Listener[];
  play: jest.Mock;
  pause: jest.Mock;
  remove: jest.Mock;
  seekTo: jest.Mock;
  addListener: jest.Mock;
}

jest.mock('expo-audio', () => {
  const players: unknown[] = [];
  return {
    __players: players,
    createAudioPlayer: jest.fn((source: unknown) => {
      if (source === 'broken') throw new Error('bad source');
      const player = {
        volume: 1,
        loop: false,
        listeners: [] as unknown[],
        play: jest.fn(),
        pause: jest.fn(),
        remove: jest.fn(),
        seekTo: jest.fn(async () => undefined),
        addListener: jest.fn(function (this: { listeners: unknown[] }, _event: string, listener: unknown) {
          player.listeners.push(listener);
        }),
      };
      players.push(player);
      return player;
    }),
    getRecordingPermissionsAsync: jest.fn(async () => ({ granted: false })),
    requestRecordingPermissionsAsync: jest.fn(async () => ({ granted: true })),
    setAudioModeAsync: jest.fn(async () => undefined),
  };
});

const ExpoAudio = jest.requireMock('expo-audio') as Record<string, jest.Mock> & { __players: FakePlayer[] };

beforeEach(() => {
  jest.clearAllMocks();
  ExpoAudio.__players.length = 0;
});

describe('formatDuration', () => {
  it('formats clocks and unknown lengths', () => {
    expect(formatDuration(7_000)).toBe('0:07');
    expect(formatDuration(161_000)).toBe('2:41');
    expect(formatDuration(3_792_000)).toBe('1:03:12');
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe('--:--');
    expect(formatDuration(-1)).toBe('--:--');
  });

  it('maps metering dBFS to 0-1', () => {
    expect(meteringToLevel(0)).toBe(1);
    expect(meteringToLevel(-20)).toBeCloseTo(0.1);
    expect(meteringToLevel(undefined)).toBe(0);
  });
});

describe('createAudioPlayer', () => {
  it('clamps volume, loops, autoplays and reports the end', async () => {
    const onEnded = jest.fn();
    const handle = createAudioPlayer();
    const player = (await handle.play('https://x/a.mp3', { volume: 3, loop: false, onEnded })) as unknown as FakePlayer;
    expect(player.volume).toBe(1);
    expect(player.play).toHaveBeenCalled();
    expect(handle.current()).toBe(player);
    player.listeners[0]({ didJustFinish: true });
    expect(onEnded).toHaveBeenCalledTimes(1);
  });

  it('releases the previous clip with stopPrevious and stops with rewind', async () => {
    const handle = createAudioPlayer();
    const first = (await handle.play('a', { autoplay: false })) as unknown as FakePlayer;
    expect(first.play).not.toHaveBeenCalled();
    await handle.play('b', { stopPrevious: true });
    expect(first.remove).toHaveBeenCalled();
    handle.stop();
    const second = ExpoAudio.__players[1];
    expect(second.pause).toHaveBeenCalled();
    expect(second.seekTo).toHaveBeenCalledWith(0);
  });

  it('returns null and calls onError when the source fails', async () => {
    const onError = jest.fn();
    expect(await createAudioPlayer().play('broken', { onError })).toBeNull();
    expect(onError).toHaveBeenCalledWith(expect.any(Error));
  });

  it('plays and stops on the shared player', async () => {
    const player = (await playAudio('chime')) as unknown as FakePlayer;
    stopAudio();
    expect(player.pause).toHaveBeenCalled();
  });
});

describe('microphone', () => {
  it('requests permission and enables recording mode', async () => {
    expect(await requestMicrophoneAccess()).toBeNull();
    expect(ExpoAudio.requestRecordingPermissionsAsync).toHaveBeenCalled();
    expect(ExpoAudio.setAudioModeAsync).toHaveBeenCalledWith({ allowsRecording: true, playsInSilentMode: true });
  });

  it('useMicrophone exposes a token once granted and maps denial messages', async () => {
    const { result } = await renderHook(() => useMicrophone({ messages: { 'permission-denied': 'Sem acesso' } }));
    expect(result.current.stream).toBeNull();
    await act(async () => result.current.start());
    expect(result.current.status).toBe('ready');
    expect(result.current.stream).toEqual({ kind: 'microphone' });

    ExpoAudio.requestRecordingPermissionsAsync.mockResolvedValueOnce({ granted: false });
    await act(async () => result.current.start());
    expect(result.current.status).toBe('error');
    expect(result.current.error).toEqual({ kind: 'permission-denied', message: 'Sem acesso' });
  });
});

describe('useAudio', () => {
  it('unlocks after a successful play and stops on unmount', async () => {
    const { result, unmount } = await renderHook(() => useAudio());
    expect(result.current.unlocked).toBe(false);
    await act(async () => result.current.play('ding'));
    expect(result.current.unlocked).toBe(true);
    const player = ExpoAudio.__players[0];
    await unmount();
    expect(player.pause).toHaveBeenCalled();
  });
});
