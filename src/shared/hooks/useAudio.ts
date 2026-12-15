import { useCallback, useEffect, useRef, useState } from 'react';
import { setAudioModeAsync, type AudioSource } from 'expo-audio';

import {
  createAudioPlayer,
  requestMicrophoneAccess,
  type AudioPlayerHandle,
  type MediaAccessError,
  type MicrophoneStatus,
  type MicrophoneStream,
  type PlayAudioOptions,
  type UseMicrophoneOptions,
  type UseMicrophoneResult,
} from '@/services/audio';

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
 * @param options - `autoStart` and per-kind error messages.
 * @returns Status, token, error and actions.
 */
export function useMicrophone(options: UseMicrophoneOptions = {}): UseMicrophoneResult {
  const { autoStart = false, messages } = options;
  const [status, setStatus] = useState<MicrophoneStatus>(autoStart ? 'requesting' : 'idle');
  const [error, setError] = useState<MediaAccessError | null>(null);
  const messagesRef = useRef(messages);
  const aliveRef = useRef(true);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const request = useCallback((): void => {
    void requestMicrophoneAccess().then((failure) => {
      if (!aliveRef.current) return;
      if (failure) {
        setError({ kind: failure.kind, message: messagesRef.current?.[failure.kind] ?? failure.message });
        setStatus('error');
        return;
      }
      setStatus('ready');
    });
  }, []);

  const start = useCallback((): void => {
    setStatus('requesting');
    setError(null);
    request();
  }, [request]);

  const stop = useCallback((): void => {
    setStatus('idle');
    void setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (autoStart) request();
  }, [autoStart, request]);

  return { status, stream: status === 'ready' ? MICROPHONE_TOKEN : null, error, start, stop };
}
