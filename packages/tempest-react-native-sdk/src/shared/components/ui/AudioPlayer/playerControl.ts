import type { AudioPlayer } from 'expo-audio';

/**
 * Writes `loop` on the native player. Kept outside the component because the
 * player is a mutable native handle, not React state.
 *
 * @param player - The `expo-audio` player.
 * @param loop - Whether playback restarts at the end.
 */
export function applyAudioLoop(player: AudioPlayer, loop: boolean): void {
  player.loop = loop;
}

/**
 * Resolves the total length in milliseconds, preferring the caller's
 * `durationMs` (a fresh recording may not report one) over the player's.
 *
 * @param durationMs - Length known by the caller.
 * @param statusSeconds - `AudioStatus.duration`, `0` while unknown.
 * @returns The length, or `Infinity` when unknown.
 */
export function resolveTotalMs(durationMs: number | undefined, statusSeconds: number): number {
  if (durationMs !== undefined && Number.isFinite(durationMs)) {
    return durationMs;
  }
  return statusSeconds > 0 ? statusSeconds * 1000 : Number.POSITIVE_INFINITY;
}
