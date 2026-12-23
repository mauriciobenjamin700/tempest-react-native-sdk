import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { requireExpoAudio } from '../../../../services/media/expoModules';
import { askThroughGate, gateFromSetting } from '../../../../services/permissions/gate';
import type { PermissionPromptSetting } from '../../../../services/permissions/promptTypes';
import { useOptionalPermissionAsk } from '../../PermissionPrompt/useOptionalPermissionAsk';

import { type AudioRecording, meteringToMeterLevel, recordingMimeType } from './recording';

/** Where the recorder is in its flow. */
export type RecorderPhase = 'idle' | 'requesting' | 'recording' | 'paused' | 'denied';

type Options = {
  maxDurationMs?: number;
  audioBitsPerSecond?: number;
  onRecorded?: (recording: AudioRecording) => void;
  onError?: (error: unknown) => void;
  permissionPrompt?: PermissionPromptSetting;
};

/**
 * Drives `AudioRecorder` on top of `expo-audio`. The microphone permission is
 * asked on the first press of Record, never on mount (a prompt the user did
 * not provoke earns a permanent block); on mount it is only read, so a
 * blocked permission is explained before the user presses anything. With
 * `permissionPrompt`, Record shows the styled pre-permission prompt first;
 * "Agora não" returns to `idle` (not `denied`) while the OS can still ask.
 *
 * Unmounting mid-recording stops the recorder and switches
 * `allowsRecording` back off; otherwise iOS keeps the session in
 * `playAndRecord` and the rest of the app plays through the earpiece. The
 * session is tracked apart from the recording (`sessionOpen`), so leaving the
 * screen while `begin` is still awaiting the prompt or `prepareToRecordAsync`
 * also closes it, and `begin` bails out after every await once unmounted
 * instead of touching the released recorder or calling back into a dead
 * component.
 *
 * The unmount `recorder.stop()` is issued synchronously inside the effect
 * cleanup: `useAudioRecorder` releases the shared object on a microtask queued
 * by its own (earlier) cleanup, and expo-modules-core only keeps it alive for
 * calls made synchronously during cleanup. A failing `pause`/`resume` keeps the
 * phase and is reported through `onError`.
 */
export function useRecorderController({
  maxDurationMs,
  audioBitsPerSecond,
  onRecorded,
  onError,
  permissionPrompt,
}: Options) {
  const audio = requireExpoAudio();
  const ask = useOptionalPermissionAsk();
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
  const sessionOpen = useRef(false);
  const unmounted = useRef(false);

  const closeSession = (): void => {
    if (!sessionOpen.current) {
      return;
    }
    sessionOpen.current = false;
    void audio.setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
  };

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

  const requestPermission = async (): Promise<boolean> => {
    const gate = gateFromSetting(permissionPrompt, ask, 'AudioRecorder');
    if (!gate) {
      return (await audio.requestRecordingPermissionsAsync()).granted;
    }
    const status = await askThroughGate(gate, 'microphone', {
      get: () => audio.getRecordingPermissionsAsync(),
      request: () => audio.requestRecordingPermissionsAsync(),
    });
    return status === 'granted';
  };

  const begin = async (): Promise<void> => {
    setResult(null);
    setPhase('requesting');
    try {
      const granted = await requestPermission();
      if (unmounted.current) {
        return;
      }
      if (!granted) {
        const current = permissionPrompt ? await audio.getRecordingPermissionsAsync() : null;
        setPhase(current && current.canAskAgain ? 'idle' : 'denied');
        return;
      }
      await audio.setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      sessionOpen.current = true;
      if (unmounted.current) {
        closeSession();
        return;
      }
      await recorder.prepareToRecordAsync();
      if (unmounted.current) {
        closeSession();
        return;
      }
      recorder.record();
      active.current = true;
      setPhase('recording');
    } catch (error) {
      closeSession();
      if (unmounted.current) {
        return;
      }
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
      sessionOpen.current = false;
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
    unmounted.current = true;
    if (!active.current) {
      closeSession();
      return;
    }
    active.current = false;
    sessionOpen.current = false;
    let stopping: Promise<unknown>;
    try {
      stopping = recorder.stop();
    } catch (error) {
      stopping = Promise.reject(error);
    }
    void stopping
      .catch(() => undefined)
      .then(() => audio.setAudioModeAsync({ allowsRecording: false }))
      .catch(() => undefined);
  });

  useEffect(() => {
    unmounted.current = false;
    return () => releaseOnUnmount();
  }, []);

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
    level: meteringToMeterLevel(state.metering),
    begin,
    stop,
    pause,
    resume,
  };
}
