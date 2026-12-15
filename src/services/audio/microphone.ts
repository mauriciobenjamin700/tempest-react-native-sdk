import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync, setAudioModeAsync } from 'expo-audio';
import { Platform } from 'react-native';

/** Classified reason the microphone could not be acquired. */
export type MediaAccessErrorKind = 'unsupported' | 'insecure' | 'permission-denied' | 'not-found' | 'in-use' | 'unknown';

/** A classified capture error with a human-readable message. */
export interface MediaAccessError {
  kind: MediaAccessErrorKind;
  message: string;
}

/**
 * Whether this platform can capture audio. Always `true` on Android and iOS;
 * `expo-audio` on web relies on `getUserMedia`, which needs a secure context.
 *
 * @returns `true` when capture can be attempted.
 */
export function isMediaCaptureSupported(): boolean {
  if (Platform.OS !== 'web') return true;
  const scope = globalThis as { navigator?: { mediaDevices?: unknown }; isSecureContext?: boolean };
  return scope.navigator?.mediaDevices !== undefined && scope.isSecureContext !== false;
}

/**
 * Ask for microphone permission and switch the audio session into recording mode
 * (`allowsRecording`, iOS needs it before `prepareToRecordAsync`).
 *
 * @returns `null` when granted, otherwise the classified error.
 */
export async function requestMicrophoneAccess(): Promise<MediaAccessError | null> {
  if (!isMediaCaptureSupported()) {
    return { kind: 'unsupported', message: 'Microphone is unavailable in this environment.' };
  }
  try {
    const current = await getRecordingPermissionsAsync();
    const response = current.granted ? current : await requestRecordingPermissionsAsync();
    if (!response.granted) {
      return { kind: 'permission-denied', message: 'Microphone permission was denied.' };
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    return null;
  } catch (error) {
    return { kind: 'unknown', message: error instanceof Error ? error.message : 'Microphone failed to start.' };
  }
}
