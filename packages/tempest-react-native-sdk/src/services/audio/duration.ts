export { formatDuration } from '../media/formatDuration';

/**
 * Convert an `expo-audio` metering reading (dBFS, `-160` silent to `0` full scale)
 * into the `0`–`1` loudness the web SDK's level meter reports.
 *
 * The `AudioRecorder` component draws its bar with another scale (the top 60 dB
 * mapped linearly, so speech fills it); this is the one `useAudioRecorder`
 * returns as `level`.
 *
 * @param db - Metering value, or `undefined` when metering is off.
 * @returns Linear amplitude clamped to `0`–`1`.
 */
export function meteringToLevel(db: number | undefined): number {
  if (db === undefined || !Number.isFinite(db)) return 0;
  return Math.max(0, Math.min(1, 10 ** (db / 20)));
}
