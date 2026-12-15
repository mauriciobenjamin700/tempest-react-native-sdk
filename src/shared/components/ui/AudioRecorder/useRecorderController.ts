import {
  getRecordingPermissionsAsync,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { type AudioRecording, meteringToLevel, recordingMimeType } from './recording';

/** Where the recorder is in its flow. */
export type RecorderPhase = 'idle' | 'requesting' | 'recording' | 'paused' | 'denied';

type Options = {
  maxDurationMs?: number;
  audioBitsPerSecond?: number;
  onRecorded?: (recording: AudioRecording) => void;
  onError?: (error: unknown) => void;
};

/**
 * Drives `AudioRecorder` on top of `expo-audio`. The microphone permission is
 * asked on the first press of Record, never on mount (a prompt the user did
 * not provoke earns a permanent block); on mount it is only read, so a
 * blocked permission is explained before the user presses anything.
 */
export function useRecorderController({ maxDurationMs, audioBitsPerSecond, onRecorded, onError }: Options) {
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    ...(audioBitsPerSecond ? { bitRate: audioBitsPerSecond } : {}),
    isMeteringEnabled: true,
  });
  const state = useAudioRecorderState(recorder, 100);
  const [phase, setPhase] = useState<RecorderPhase>('idle');
  const [result, setResult] = useState<AudioRecording | null>(null);
  const stopping = useRef(false);

  useEffect(() => {
    void getRecordingPermissionsAsync()
      .then((permission) => {
        if (!permission.granted && !permission.canAskAgain) {
          setPhase('denied');
        }
      })
      .catch(() => undefined);
  }, []);

  const begin = async (): Promise<void> => {
    setResult(null);
    setPhase('requesting');
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setPhase('denied');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setPhase('recording');
    } catch (error) {
      setPhase('idle');
      onError?.(error);
    }
  };

  const stop = async (): Promise<void> => {
    if (stopping.current) {
      return;
    }
    stopping.current = true;
    const durationMs = state.durationMillis;
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
    } catch (error) {
      onError?.(error);
    }
    stopping.current = false;
    setPhase('idle');
    const uri = recorder.uri;
    if (!uri) {
      return;
    }
    const recording: AudioRecording = { uri, mimeType: recordingMimeType(uri), durationMs };
    setResult(recording);
    onRecorded?.(recording);
  };

  const pause = (): void => {
    recorder.pause();
    setPhase('paused');
  };

  const resume = (): void => {
    recorder.record();
    setPhase('recording');
  };

  const reachedMax =
    phase === 'recording' && maxDurationMs !== undefined && state.durationMillis >= maxDurationMs;

  const stopAtMax = useEffectEvent(() => {
    void stop();
  });

  useEffect(() => {
    if (reachedMax) {
      void Promise.resolve().then(stopAtMax);
    }
  }, [reachedMax]);

  return {
    phase,
    result,
    durationMs: state.durationMillis,
    level: meteringToLevel(state.metering),
    begin,
    stop,
    pause,
    resume,
  };
}
