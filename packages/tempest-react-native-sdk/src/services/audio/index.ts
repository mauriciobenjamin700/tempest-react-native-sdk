export { createAudioPlayer, playAudio, stopAudio } from './audio-player';
export type { AudioPlayerHandle, PlayAudioOptions } from './audio-player';
export { formatDuration, meteringToLevel } from './duration';
export { isMediaCaptureSupported, requestMicrophoneAccess } from './microphone';
export type { MediaAccessError, MediaAccessErrorKind, RequestMicrophoneAccessOptions } from './microphone';
export type {
  AudioRecorderStatus,
  AudioRecording,
  MicrophoneStatus,
  MicrophoneStream,
  UseAudioRecorderOptions,
  UseAudioRecorderResult,
  UseMicrophoneOptions,
  UseMicrophoneResult,
} from './types';
