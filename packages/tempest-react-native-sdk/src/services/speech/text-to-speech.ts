import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

/** A voice installed on the device. */
export type SpeechVoice = Speech.Voice;

/** Options of {@link speak}. */
export interface SpeakOptions {
  /** IETF BCP 47 language, e.g. `"pt-BR"`. */
  language?: string;
  /** A voice `identifier` from {@link getSpeechVoices}. */
  voice?: string;
  /** Pitch; `1` is normal. */
  pitch?: number;
  /** Rate; `1` is normal. */
  rate?: number;
  /** Volume from `0` to `1` (web and iOS). */
  volume?: number;
  onStart?: () => void;
  onDone?: () => void;
  onStopped?: () => void;
  onError?: (error: Error) => void;
}

/**
 * Speak `text` with the platform voice (Android, iOS, web) through
 * `expo-speech`. Queued after any utterance already in progress.
 *
 * Native addition: the web SDK's `speech` module is speech-to-text (Whisper on
 * ONNX Runtime), which has no React Native runtime installed here; text-to-speech
 * is what `expo-speech` gives every platform. On iOS no sound plays in silent
 * mode. Text longer than `Speech.maxSpeechInputLength` is cut there.
 *
 * @param text - What to say.
 * @param options - Voice, language and lifecycle callbacks.
 */
export function speak(text: string, options: SpeakOptions = {}): void {
  const limit = Speech.maxSpeechInputLength;
  const input = Number.isFinite(limit) && text.length > limit ? text.slice(0, limit) : text;
  Speech.speak(input, options);
}

/** Interrupt the current utterance and clear the queue. */
export function stopSpeaking(): Promise<void> {
  return Speech.stop();
}

/** Whether pausing works here — iOS and web only (not Android). */
export function canPauseSpeech(): boolean {
  return Platform.OS !== 'android';
}

/** Pause speech (iOS, web). Resolves without effect on Android. */
export async function pauseSpeaking(): Promise<void> {
  if (canPauseSpeech()) await Speech.pause();
}

/** Resume paused speech (iOS, web). Resolves without effect on Android. */
export async function resumeSpeaking(): Promise<void> {
  if (canPauseSpeech()) await Speech.resume();
}

/** Whether something is being spoken (also `true` while paused). */
export function isSpeaking(): Promise<boolean> {
  return Speech.isSpeakingAsync();
}

/**
 * List installed voices, optionally only those of a language prefix.
 *
 * @param language - e.g. `"pt"` or `"pt-BR"`; matched case-insensitively as a prefix.
 * @returns The voices.
 */
export async function getSpeechVoices(language?: string): Promise<SpeechVoice[]> {
  const voices = await Speech.getAvailableVoicesAsync();
  if (!language) return voices;
  const prefix = language.toLowerCase();
  return voices.filter((voice) => voice.language.toLowerCase().replace('_', '-').startsWith(prefix));
}
