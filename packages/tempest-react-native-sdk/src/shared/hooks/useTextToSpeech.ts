import { useCallback, useEffect, useRef, useState } from 'react';

import {
  canPauseSpeech,
  pauseSpeaking,
  resumeSpeaking,
  speak as speakText,
  stopSpeaking,
  type SpeakOptions,
} from '../../services/speech/text-to-speech';

/** Playback status of {@link useTextToSpeech}. */
export type TextToSpeechStatus = 'idle' | 'speaking' | 'paused';

/** What {@link useTextToSpeech} returns. */
export interface UseTextToSpeechResult {
  status: TextToSpeechStatus;
  /** `true` while speaking or paused. */
  speaking: boolean;
  /** Whether `pause`/`resume` work on this platform (not Android). */
  canPause: boolean;
  /** Last error reported by the engine. */
  error: Error | null;
  /** Stop anything in progress and speak `text`. */
  speak: (text: string, options?: SpeakOptions) => void;
  stop: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
}

/**
 * Text-to-speech state for a component — native addition built on
 * `expo-speech` (see `speak`). Speech is stopped on unmount.
 *
 * @param defaults - Options applied to every `speak` call (overridable per call).
 * @returns Status and actions.
 */
export function useTextToSpeech(defaults: SpeakOptions = {}): UseTextToSpeechResult {
  const [status, setStatus] = useState<TextToSpeechStatus>('idle');
  const [error, setError] = useState<Error | null>(null);
  const defaultsRef = useRef<SpeakOptions>(defaults);
  const utterance = useRef<number>(0);
  useEffect(() => {
    defaultsRef.current = defaults;
  });

  useEffect(
    () => () => {
      utterance.current += 1;
      void stopSpeaking();
    },
    []
  );

  const speak = useCallback((text: string, options: SpeakOptions = {}): void => {
    const merged = { ...defaultsRef.current, ...options };
    const id = (utterance.current += 1);
    const settle = (): void => {
      if (utterance.current === id) setStatus('idle');
    };
    setError(null);
    void stopSpeaking();
    setStatus('speaking');
    speakText(text, {
      ...merged,
      onDone: () => {
        settle();
        merged.onDone?.();
      },
      onStopped: () => {
        settle();
        merged.onStopped?.();
      },
      onError: (failure) => {
        settle();
        if (utterance.current === id) setError(failure);
        merged.onError?.(failure);
      },
    });
  }, []);

  const stop = useCallback(async (): Promise<void> => {
    utterance.current += 1;
    await stopSpeaking();
    setStatus('idle');
  }, []);

  const pause = useCallback(async (): Promise<void> => {
    if (!canPauseSpeech()) return;
    await pauseSpeaking();
    setStatus((current) => (current === 'speaking' ? 'paused' : current));
  }, []);

  const resume = useCallback(async (): Promise<void> => {
    if (!canPauseSpeech()) return;
    await resumeSpeaking();
    setStatus((current) => (current === 'paused' ? 'speaking' : current));
  }, []);

  return {
    status,
    speaking: status !== 'idle',
    canPause: canPauseSpeech(),
    error,
    speak,
    stop,
    pause,
    resume,
  };
}
