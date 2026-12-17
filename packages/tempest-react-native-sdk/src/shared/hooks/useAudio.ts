import { useCallback, useEffect, useRef, useState } from 'react';
import { setAudioModeAsync, type AudioSource } from 'expo-audio';

import {
  createAudioPlayer,
  type AudioPlayerHandle,
  type PlayAudioOptions,
} from '../../services/audio/audio-player';
import { requestMicrophoneAccess, type MediaAccessError } from '../../services/audio/microphone';
import {
  type MicrophoneStatus,
  type MicrophoneStream,
  type UseMicrophoneOptions,
  type UseMicrophoneResult,
} from '../../services/audio/types';

/** Value returned by {@link useAudio}. */
export interface UseAudioResult {
  /** Play `src` on the hook's private player. */
  play: (src: AudioSource, options?: PlayAudioOptions) => Promise<void>;
  /** Stop the current clip. */
  stop: () => void;
  /**
   * `true` after the first successful `play()`. Native has no autoplay policy, so
   * this only mirrors the web field.
   */
  unlocked: boolean;
}

/**
 * Hook-managed audio player on `expo-audio`: each component gets its own
 * {@link AudioPlayerHandle}, and unmounting stops and releases every clip it
 * started (overlapping ones included) through `dispose()`.
 *
 * @returns Play/stop actions.
 */
export function useAudio(): UseAudioResult {
  const [player] = useState<AudioPlayerHandle>(() => createAudioPlayer());
  const [unlocked, setUnlocked] = useState<boolean>(false);

  useEffect(() => () => player.dispose(), [player]);

  const play = useCallback(
    async (src: AudioSource, options?: PlayAudioOptions): Promise<void> => {
      const result = await player.play(src, options);
      if (result) setUnlocked(true);
    },
    [player],
  );

  const stop = useCallback((): void => player.stop(), [player]);

  return { play, stop, unlocked };
}

const MICROPHONE_TOKEN: MicrophoneStream = Object.freeze({ kind: 'microphone' as const });

/**
 * Microphone permission with the web SDK's `useMicrophone` result shape.
 *
 * Native divergence: `stream` is a {@link MicrophoneStream} token, not a
 * `MediaStream`, and the web capture constraints (`deviceId`, `echoCancellation`,
 * `noiseSuppression`, `autoGainControl`, `constraints`) do not exist — the OS
 * applies its own voice processing. Pass `stream` to `useAudioRecorder`.
 * `start()` switches the audio session into recording mode; `stop()` switches
 * it back (`allowsRecording: false`), because on iOS a play-and-record session
 * routes all later playback to the quiet earpiece. Call `stop()` once
 * recording is over; the recorder cancels an in-flight take when `stream`
 * goes `null`.
 *
 * Every request carries a generation number that `stop()` and unmount bump:
 * a request still waiting on the permission prompt when the user stops (or
 * the component unmounts) never turns recording mode on nor reports
 * `'ready'`, and unmounting with the session open switches it back off too.
 *
 * @param options - `autoStart` and per-kind error messages.
 * @returns Status, token, error and actions.
 */
export function useMicrophone(options: UseMicrophoneOptions = {}): UseMicrophoneResult {
  const { autoStart = false, messages } = options;
  const [status, setStatus] = useState<MicrophoneStatus>(autoStart ? 'requesting' : 'idle');
  const [error, setError] = useState<MediaAccessError | null>(null);
  const messagesRef = useRef(messages);
  const generation = useRef(0);
  const sessionOpen = useRef(false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(
    () => () => {
      generation.current += 1;
      if (sessionOpen.current) {
        sessionOpen.current = false;
        void setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
      }
    },
    []
  );

  const request = useCallback((): void => {
    generation.current += 1;
    const current = generation.current;
    const fail = (failure: MediaAccessError): void => {
      setError({ kind: failure.kind, message: messagesRef.current?.[failure.kind] ?? failure.message });
      setStatus('error');
    };
    void requestMicrophoneAccess({ enableRecording: false }).then(async (failure) => {
      if (current !== generation.current) return;
      if (failure) {
        fail(failure);
        return;
      }
      try {
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      } catch (error) {
        if (current === generation.current) {
          fail({ kind: 'unknown', message: error instanceof Error ? error.message : 'Microphone failed to start.' });
        }
        return;
      }
      if (current !== generation.current) {
        void setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
        return;
      }
      sessionOpen.current = true;
      setStatus('ready');
    });
  }, []);

  const start = useCallback((): void => {
    setStatus('requesting');
    setError(null);
    request();
  }, [request]);

  const stop = useCallback((): void => {
    generation.current += 1;
    sessionOpen.current = false;
    setStatus('idle');
    void setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (autoStart) request();
  }, [autoStart, request]);

  return { status, stream: status === 'ready' ? MICROPHONE_TOKEN : null, error, start, stop };
}
