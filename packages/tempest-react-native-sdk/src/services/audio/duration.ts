/**
 * Format a length in milliseconds as a clock: `0:07`, `2:41`, `1:03:12`.
 *
 * Returns `"--:--"` for anything not finite or negative (an unknown duration), and
 * shows the hour field only when there is one.
 *
 * @param ms - Length in milliseconds, or a non-finite value for "unknown".
 * @returns A clock string.
 */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '--:--';
  const total = Math.floor(ms / 1000);
  const seconds = total % 60;
  const minutes = Math.floor(total / 60) % 60;
  const hours = Math.floor(total / 3600);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

/**
 * Convert an `expo-audio` metering reading (dBFS, `-160` silent to `0` full scale)
 * into the `0`–`1` loudness the web SDK's level meter reports.
 *
 * @param db - Metering value, or `undefined` when metering is off.
 * @returns Linear amplitude clamped to `0`–`1`.
 */
export function meteringToLevel(db: number | undefined): number {
  if (db === undefined || !Number.isFinite(db)) return 0;
  return Math.max(0, Math.min(1, 10 ** (db / 20)));
}
