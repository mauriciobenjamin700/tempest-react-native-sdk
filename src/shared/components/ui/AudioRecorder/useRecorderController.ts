import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { requireExpoAudio } from '@/services/media';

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
 *
 * Unmounting mid-recording stops the recorder and switches
 * `allowsRecording` back off; otherwise iOS keeps the session in
 * `playAndRecord` and the rest of the app plays through the earpiece. A
 * failing `pause`/`resume` keeps the phase and is reported through
 * `onError`.
 */
export function useRecorderController({ maxDurationMs, audioBitsPerSecond, onRecorded, onError }: Options) {
  const audio = requireExpoAudio();
  const recorder = audio.useAudioRecorder({
    ...audio.RecordingPresets.HIGH_QUALITY,
    ...(audioBitsPerSecond ? { bitRate: audioBitsPerSecond } : {}),
    isMeteringEnabled: true,
  });
  const state = audio.useAudioRecorderState(recorder, 100);
  const [phase, setPhase] = useState<RecorderPhase>('idle');
  const [result, setResult] = useState<AudioRecording | null>(null);
  const stopping = useRef(false);
  const active = useRef(false);

  useEffect(() => {
    void audio
      .getRecordingPermissionsAsync()
      .then((permission) => {
        if (!permission.granted && !permission.canAskAgain) {
          setPhase('denied');
        }
      })
      .catch(() => undefined);
  }, [audio]);

  const begin = async (): Promise<void> => {
    setResult(null);
    setPhase('requesting');
    try {
      const permission = await audio.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setPhase('denied');
        return;
      }
      await audio.setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      active.current = true;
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
    active.current = false;
    const durationMs = state.durationMillis;
    try {
      await recorder.stop();
      await audio.setAudioModeAsync({ allowsRecording: false });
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
    try {
      recorder.pause();
      setPhase('paused');
    } catch (error) {
      onError?.(error);
    }
  };

  const resume = (): void => {
    try {
      recorder.record();
      setPhase('recording');
    } catch (error) {
      onError?.(error);
    }
  };

  const releaseOnUnmount = useEffectEvent(() => {
    if (!active.current) {
      return;
    }
    active.current = false;
    void Promise.resolve()
      .then(() => recorder.stop())
      .catch(() => undefined)
      .then(() => audio.setAudioModeAsync({ allowsRecording: false }))
      .catch(() => undefined);
  });

  useEffect(() => () => releaseOnUnmount(), []);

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
