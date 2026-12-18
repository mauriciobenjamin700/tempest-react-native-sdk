import { act, renderHook } from '@testing-library/react-native';

import { useAudioRecorder } from '../../../shared/hooks/useAudioRecorder';

jest.mock('expo-audio', () => {
  const recorder = {
    uri: 'file:///rec.m4a',
    prepareToRecordAsync: jest.fn(async () => undefined),
    record: jest.fn(),
    pause: jest.fn(),
    stop: jest.fn(async () => undefined),
    getStatus: jest.fn(() => ({ durationMillis: 4200 })),
  };
  const state = { durationMillis: 0, metering: -20 as number | undefined };
  return {
    __recorder: recorder,
    __state: state,
    RecordingPresets: { HIGH_QUALITY: { extension: '.m4a', bitRate: 128000 } },
    useAudioRecorder: jest.fn(() => recorder),
    useAudioRecorderState: jest.fn(() => ({ ...state })),
  };
});

interface MockModule {
  __recorder: Record<string, jest.Mock> & { uri: string };
  __state: { durationMillis: number; metering?: number };
  useAudioRecorder: jest.Mock;
}

const ExpoAudio = jest.requireMock('expo-audio') as MockModule;
const MIC = { kind: 'microphone' as const };

beforeEach(() => {
  jest.clearAllMocks();
  ExpoAudio.__state.durationMillis = 0;
});

describe('useAudioRecorder', () => {
  it('is not ready without a microphone token', async () => {
    const { result } = await renderHook(() => useAudioRecorder(null));
    expect(result.current.ready).toBe(false);
    await act(async () => result.current.start());
    expect(ExpoAudio.__recorder.record).not.toHaveBeenCalled();
  });

  it('records, pauses, resumes and stops into a file recording', async () => {
    const onRecorded = jest.fn();
    const { result } = await renderHook(() => useAudioRecorder(MIC, { onRecorded, audioBitsPerSecond: 64000 }));
    expect(ExpoAudio.useAudioRecorder).toHaveBeenCalledWith(
      expect.objectContaining({ bitRate: 64000, isMeteringEnabled: true }),
    );
    await act(async () => result.current.start());
    expect(ExpoAudio.__recorder.prepareToRecordAsync).toHaveBeenCalled();
    expect(ExpoAudio.__recorder.record).toHaveBeenCalled();
    expect(result.current.status).toBe('recording');
    expect(result.current.level).toBeCloseTo(0.1);

    await act(async () => result.current.pause());
    expect(result.current.status).toBe('paused');
    expect(result.current.level).toBe(0);
    await act(async () => result.current.resume());
    expect(ExpoAudio.__recorder.record).toHaveBeenCalledTimes(2);

    let recording: unknown;
    await act(async () => {
      recording = await result.current.stop();
    });
    const expected = { uri: 'file:///rec.m4a', mimeType: 'audio/mp4', durationMs: 4200 };
    expect(recording).toEqual(expected);
    expect(result.current.recording).toEqual(expected);
    expect(result.current.durationMs).toBe(4200);
    expect(result.current.status).toBe('stopped');
    expect(onRecorded).toHaveBeenCalledWith(expected);
  });

  it('cancels the take when the microphone token goes away', async () => {
    const { result, rerender } = await renderHook(
      ({ stream }: { stream: typeof MIC | null }) => useAudioRecorder(stream),
      { initialProps: { stream: MIC as typeof MIC | null } },
    );
    await act(async () => result.current.start());
    expect(result.current.status).toBe('recording');
    await rerender({ stream: null });
    expect(ExpoAudio.__recorder.stop).toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
    expect(result.current.ready).toBe(false);
  });

  it('stops by itself at maxDurationMs', async () => {
    jest.useFakeTimers();
    try {
      const onRecorded = jest.fn();
      const { result } = await renderHook(() => useAudioRecorder(MIC, { maxDurationMs: 1000, onRecorded, tickMs: 10 }));
      await act(async () => result.current.start());
      expect(ExpoAudio.__recorder.stop).not.toHaveBeenCalled();
      await act(async () => {
        await jest.advanceTimersByTimeAsync(10);
      });
      expect(ExpoAudio.__recorder.stop).toHaveBeenCalled();
      expect(onRecorded).toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('reports a prepare failure and cancels cleanly', async () => {
    const onError = jest.fn();
    ExpoAudio.__recorder.prepareToRecordAsync.mockRejectedValueOnce(new Error('busy'));
    const { result } = await renderHook(() => useAudioRecorder(MIC, { onError }));
    await act(async () => result.current.start());
    expect(onError).toHaveBeenCalledWith(expect.any(Error));
    expect(result.current.status).toBe('idle');

    await act(async () => result.current.start());
    await act(async () => result.current.cancel());
    expect(result.current.status).toBe('idle');
    expect(result.current.recording).toBeNull();
  });

  it('never starts recording when cancelled while prepare is pending', async () => {
    let prepared: () => void = () => undefined;
    ExpoAudio.__recorder.prepareToRecordAsync.mockImplementationOnce(
      () => new Promise<void>((resolve) => (prepared = resolve)),
    );
    const { result } = await renderHook(() => useAudioRecorder(MIC));
    await act(async () => result.current.start());
    await act(async () => result.current.cancel());
    await act(async () => prepared());
    expect(ExpoAudio.__recorder.record).not.toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
  });

  it('never starts recording when the stream goes away while prepare is pending', async () => {
    let prepared: () => void = () => undefined;
    ExpoAudio.__recorder.prepareToRecordAsync.mockImplementationOnce(
      () => new Promise<void>((resolve) => (prepared = resolve)),
    );
    const { result, rerender } = await renderHook(
      ({ stream }: { stream: typeof MIC | null }) => useAudioRecorder(stream),
      { initialProps: { stream: MIC as typeof MIC | null } },
    );
    await act(async () => result.current.start());
    await rerender({ stream: null });
    await act(async () => prepared());
    expect(ExpoAudio.__recorder.record).not.toHaveBeenCalled();
  });
});
