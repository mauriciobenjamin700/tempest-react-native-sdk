import type { MediaAccessError } from './microphone';

/** Lifecycle of a recording, same states as the web SDK. */
export type AudioRecorderStatus = 'idle' | 'recording' | 'paused' | 'stopped';

/**
 * Token standing for granted microphone access.
 *
 * Native stand-in for the web `MediaStream`: React Native has no stream object, the
 * recorder opens the device itself. Keeping a token lets the web call site
 * `useAudioRecorder(mic.stream, options)` work unchanged.
 */
export interface MicrophoneStream {
  readonly kind: 'microphone';
}

/** A finished recording. */
export interface AudioRecording {
  /**
   * Local file URI of the audio (`file://…` on native, a `blob:` URL on web).
   * Native divergence: the web SDK hands back a `Blob`; upload the recording
   * with `createUploadFormData([recording])` from `/media` instead.
   */
  uri: string;
  /** Container produced: `audio/mp4` (`.m4a`) on native, `audio/webm` on web. */
  mimeType: string;
  /** Recorded length, excluding time spent paused. */
  durationMs: number;
}

/** Microphone lifecycle of {@link useMicrophone}. */
export type MicrophoneStatus = 'idle' | 'requesting' | 'ready' | 'error';

/** Options of `useMicrophone`. */
export interface UseMicrophoneOptions {
  /** Ask for permission on mount. Default `false`. */
  autoStart?: boolean;
  /** Override the message for an error kind. */
  messages?: Partial<Record<MediaAccessError['kind'], string>>;
}

/** Value returned by `useMicrophone`. */
export interface UseMicrophoneResult {
  status: MicrophoneStatus;
  /** Access token once granted, `null` otherwise. */
  stream: MicrophoneStream | null;
  error: MediaAccessError | null;
  /** Ask for permission (idempotent once ready). */
  start: () => void;
  /** Drop the token. The OS releases the device when the recorder stops. */
  stop: () => void;
}

/** Options of `useAudioRecorder`. */
export interface UseAudioRecorderOptions {
  /** Target bitrate. Default 128000 (the `HIGH_QUALITY` preset). */
  audioBitsPerSecond?: number;
  /** Stop automatically after this many milliseconds (paused time excluded). */
  maxDurationMs?: number;
  /** Called once the recording is assembled, by `stop()` or `maxDurationMs`. */
  onRecorded?: (recording: AudioRecording) => void;
  /** Recorder-level failure. */
  onError?: (error: unknown) => void;
  /** How often the clock and the level are published, in ms. Default 100. */
  tickMs?: number;
  /** Skip metering. Default `false`. */
  disableLevelMeter?: boolean;
}

/** Value returned by `useAudioRecorder`. */
export interface UseAudioRecorderResult {
  status: AudioRecorderStatus;
  durationMs: number;
  /** Loudness 0–1, or `0` when metering is off or nothing is recording. */
  level: number;
  recording: AudioRecording | null;
  error: unknown;
  /** `false` until a microphone token is passed in. */
  ready: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => Promise<AudioRecording | null>;
  cancel: () => void;
}
