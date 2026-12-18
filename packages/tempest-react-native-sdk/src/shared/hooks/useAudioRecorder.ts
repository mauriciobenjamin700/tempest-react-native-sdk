import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  RecordingPresets,
  useAudioRecorder as useExpoAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from 'expo-audio';

import { meteringToLevel } from '../../services/audio/duration';
import {
  type AudioRecorderStatus,
  type AudioRecording,
  type MicrophoneStream,
  type UseAudioRecorderOptions,
  type UseAudioRecorderResult,
} from '../../services/audio/types';

function discard(recorder: { stop: () => Promise<void> }): void {
  try {
    void recorder.stop().catch(() => undefined);
  } catch {
    return;
  }
}

/**
 * Record the microphone with a clock, a level meter and the web SDK's state
 * machine, on `expo-audio`.
 *
 * Pass `useMicrophone().stream`; the hook stays `ready: false` until there is one,
 * and cancels an in-flight recording when it goes back to `null` (the web SDK
 * cancels when the stream ends).
 * Native divergences: the recording is a file `uri` (not a `Blob`) in `.m4a`
 * (`audio/mp4`) on Android/iOS; `mimeType`, `timesliceMs` and `onChunk` do not
 * exist because `expo-audio` writes one file and cannot stream chunks; the level
 * comes from the recorder's metering (dBFS converted to 0–1).
 *
 * `start()` moves to `'recording'` before `prepareToRecordAsync` resolves; a
 * start token, bumped by `stop()`, `cancel()`, the stream going `null` and
 * unmount, keeps a take cancelled during that wait from calling `record()`
 * afterwards and leaving the microphone running with no state tracking it.
 *
 * @param stream - Microphone token, or `null` while permission is pending.
 * @param options - See {@link UseAudioRecorderOptions}.
 * @returns Recorder state and actions.
 */
export function useAudioRecorder(
  stream: MicrophoneStream | null,
  options: UseAudioRecorderOptions = {},
): UseAudioRecorderResult {
  const { audioBitsPerSecond, maxDurationMs, onRecorded, onError, tickMs = 100, disableLevelMeter = false } = options;
  const recordingOptions = useMemo<RecordingOptions>(
    () => ({
      ...RecordingPresets.HIGH_QUALITY,
      ...(audioBitsPerSecond ? { bitRate: audioBitsPerSecond } : {}),
      isMeteringEnabled: !disableLevelMeter,
    }),
    [audioBitsPerSecond, disableLevelMeter],
  );
  const recorder = useExpoAudioRecorder(recordingOptions);
  const state = useAudioRecorderState(recorder, tickMs);
  const [status, setStatus] = useState<AudioRecorderStatus>('idle');
  const [recording, setRecording] = useState<AudioRecording | null>(null);
  const [error, setError] = useState<unknown>(null);
  const callbacks = useRef({ onRecorded, onError });
  const statusRef = useRef<AudioRecorderStatus>('idle');
  const startToken = useRef(0);
  const ready = stream !== null;

  useEffect(() => {
    callbacks.current = { onRecorded, onError };
  }, [onRecorded, onError]);

  const move = useCallback((next: AudioRecorderStatus): void => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const fail = useCallback(
    (err: unknown): void => {
      setError(err);
      move('idle');
      callbacks.current.onError?.(err);
    },
    [move],
  );

  const active = status === 'recording' || status === 'paused';
  const durationMs = active || status === 'stopped' ? (recording?.durationMs ?? state.durationMillis) : 0;

  const stop = useCallback(async (): Promise<AudioRecording | null> => {
    if (statusRef.current !== 'recording' && statusRef.current !== 'paused') return null;
    startToken.current += 1;
    const elapsed = recorder.getStatus().durationMillis;
    try {
      await recorder.stop();
    } catch (err) {
      fail(err);
      return null;
    }
    const result: AudioRecording = {
      uri: recorder.uri ?? '',
      mimeType: Platform.OS === 'web' ? 'audio/webm' : 'audio/mp4',
      durationMs: elapsed,
    };
    setRecording(result);
    move('stopped');
    callbacks.current.onRecorded?.(result);
    return result;
  }, [recorder, fail, move]);

  useEffect(() => {
    if (status !== 'recording' || maxDurationMs === undefined) return;
    const id = setInterval(() => {
      if (recorder.getStatus().durationMillis >= maxDurationMs) void stop();
    }, tickMs);
    return () => clearInterval(id);
  }, [status, maxDurationMs, tickMs, recorder, stop]);

  const start = useCallback((): void => {
    if (!ready || statusRef.current === 'recording' || statusRef.current === 'paused') return;
    setRecording(null);
    setError(null);
    move('recording');
    startToken.current += 1;
    const token = startToken.current;
    void recorder
      .prepareToRecordAsync()
      .then(() => {
        if (token === startToken.current) recorder.record();
      })
      .catch((err: unknown) => {
        if (token === startToken.current) fail(err);
      });
  }, [ready, recorder, fail, move]);

  const pause = useCallback((): void => {
    if (statusRef.current !== 'recording') return;
    recorder.pause();
    move('paused');
  }, [recorder, move]);

  const resume = useCallback((): void => {
    if (statusRef.current !== 'paused') return;
    recorder.record();
    move('recording');
  }, [recorder, move]);

  const cancel = useCallback((): void => {
    startToken.current += 1;
    if (statusRef.current === 'recording' || statusRef.current === 'paused') {
      discard(recorder);
    }
    setRecording(null);
    move('idle');
  }, [recorder, move]);

  useEffect(() => {
    if (ready) return;
    startToken.current += 1;
    if (statusRef.current === 'recording' || statusRef.current === 'paused') {
      discard(recorder);
      setRecording(null);
      move('idle');
    }
  }, [ready, recorder, move]);

  useEffect(
    () => () => {
      startToken.current += 1;
      if (statusRef.current === 'recording' || statusRef.current === 'paused') {
        discard(recorder);
      }
    },
    [recorder],
  );

  const level = status === 'recording' && !disableLevelMeter ? meteringToLevel(state.metering) : 0;

  return { status, durationMs, level, recording, error, ready, start, pause, resume, stop, cancel };
}
