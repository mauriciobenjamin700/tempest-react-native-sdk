/**
 * Jest stand-in for `expo-audio`, whose entry patches `AudioModule.AudioRecorder`
 * at import time and so crashes outside a native runtime. Any suite that imports
 * `@/shared/hooks` loads it transitively; suites exercising audio provide their
 * own `jest.mock('expo-audio', factory)`.
 */
const recorder = {
  uri: null,
  prepareToRecordAsync: jest.fn(async () => undefined),
  record: jest.fn(),
  pause: jest.fn(),
  stop: jest.fn(async () => undefined),
  getStatus: jest.fn(() => ({ durationMillis: 0, isRecording: false, canRecord: false })),
};

export const RecordingPresets = {
  HIGH_QUALITY: { extension: '.m4a', sampleRate: 44100, numberOfChannels: 2, bitRate: 128000 },
  LOW_QUALITY: { extension: '.m4a', sampleRate: 44100, numberOfChannels: 2, bitRate: 64000 },
};

export const createAudioPlayer = jest.fn(() => ({
  volume: 1,
  loop: false,
  play: jest.fn(),
  pause: jest.fn(),
  remove: jest.fn(),
  seekTo: jest.fn(async () => undefined),
  addListener: jest.fn(() => ({ remove: jest.fn() })),
}));
export const useAudioRecorder = jest.fn(() => recorder);
export const useAudioRecorderState = jest.fn(() => ({ durationMillis: 0, isRecording: false, canRecord: false }));
export const getRecordingPermissionsAsync = jest.fn(async () => ({ granted: true }));
export const requestRecordingPermissionsAsync = jest.fn(async () => ({ granted: true }));
export const setAudioModeAsync = jest.fn(async () => undefined);
