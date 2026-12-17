/**
 * `tempest-react-native-sdk/speech` entry.
 */
export {
  canPauseSpeech,
  getSpeechVoices,
  isSpeaking,
  pauseSpeaking,
  resumeSpeaking,
  speak,
  stopSpeaking,
  type SpeakOptions,
  type SpeechVoice,
} from '../services/speech/text-to-speech';

export {
  useTextToSpeech,
  type TextToSpeechStatus,
  type UseTextToSpeechResult,
} from '../shared/hooks/useTextToSpeech';
