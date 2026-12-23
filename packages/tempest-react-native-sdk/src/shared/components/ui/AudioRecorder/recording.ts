/**
 * A finished recording. Mirrors the web SDK `AudioRecording`, with `uri` in
 * place of `blob`: `expo-audio` writes a file (`file://` on Android/iOS, a
 * `blob:` URL on web), which is what `FormData` and `AudioPlayer` take.
 */
export type AudioRecording = {
  /** Where the audio was written. */
  uri: string;
  /** Container actually produced, inferred from the file extension. */
  mimeType: string;
  /** Recorded length, excluding time spent paused. */
  durationMs: number;
};

const MIME_BY_EXTENSION: Record<string, string> = {
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  caf: 'audio/x-caf',
  '3gp': 'audio/3gpp',
  wav: 'audio/wav',
  webm: 'audio/webm',
  ogg: 'audio/ogg',
};

/**
 * Infers the MIME type of a recording from its URI. A `blob:` URL has no
 * extension; on web `expo-audio` records WebM, so that is the fallback.
 *
 * @param uri - The recording URI.
 * @returns The MIME type.
 */
export function recordingMimeType(uri: string): string {
  const match = /\.([a-z0-9]+)(?:[?#].*)?$/i.exec(uri);
  const extension = match?.[1]?.toLowerCase();
  return (extension && MIME_BY_EXTENSION[extension]) || 'audio/webm';
}

/**
 * Maps a metering reading in dBFS (`-160` … `0`) onto a `0`–`1` level. The
 * bottom 60 dB are folded to zero: below that is room noise, and a linear
 * scale over the full range would keep the meter almost empty for speech.
 *
 * Deliberately not `meteringToLevel` of `/audio` (what `useAudioRecorder`
 * reports): that one converts dBFS to linear amplitude (`10^(dB/20)`), the
 * scale of the web SDK's level meter, which reads `0.1` at `-20 dB` where this
 * one reads `0.67`. This one only drives the bar of `AudioRecorder`; using the
 * other would empty the bar for normal speech.
 *
 * @param metering - `RecorderState.metering`, `undefined` when unavailable.
 * @returns The level for the meter.
 */
export function meteringToMeterLevel(metering: number | undefined): number {
  if (metering === undefined || !Number.isFinite(metering)) {
    return 0;
  }
  return Math.min(1, Math.max(0, (metering + 60) / 60));
}
