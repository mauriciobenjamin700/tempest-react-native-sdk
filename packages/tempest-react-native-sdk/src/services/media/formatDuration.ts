/**
 * Formats a length in milliseconds as a clock: `0:07`, `2:41`, `1:03:12`.
 *
 * Ported from the web SDK `formatDuration`. Anything not finite (or negative)
 * renders `"--:--"`, so a player that does not know its length yet never shows
 * `NaN:aN`. The hour field appears only when there is one.
 *
 * @param ms - Length in milliseconds, or a non-finite value for "unknown".
 * @returns A clock string.
 */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) {
    return '--:--';
  }
  const total = Math.floor(ms / 1000);
  const seconds = total % 60;
  const minutes = Math.floor(total / 60) % 60;
  const hours = Math.floor(total / 3600);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}
