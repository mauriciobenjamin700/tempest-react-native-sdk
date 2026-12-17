/**
 * `tempest-react-native-sdk/audio` entry.
 */
export {
  createAudioPlayer,
  playAudio,
  stopAudio,
  type AudioPlayerHandle,
  type PlayAudioOptions,
} from '../services/audio/audio-player';
export { formatDuration, meteringToLevel } from '../services/audio/duration';
export {
  isMediaCaptureSupported,
  requestMicrophoneAccess,
  type MediaAccessError,
  type MediaAccessErrorKind,
  type RequestMicrophoneAccessOptions,
} from '../services/audio/microphone';
export {
  type AudioRecorderStatus,
  type AudioRecording,
  type MicrophoneStatus,
  type MicrophoneStream,
  type UseAudioRecorderOptions,
  type UseAudioRecorderResult,
  type UseMicrophoneOptions,
  type UseMicrophoneResult,
} from '../services/audio/types';

export { useAudio, useMicrophone, type UseAudioResult } from '../shared/hooks/useAudio';

export { useAudioRecorder } from '../shared/hooks/useAudioRecorder';
