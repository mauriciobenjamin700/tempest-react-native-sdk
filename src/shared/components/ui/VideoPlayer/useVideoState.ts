import type { VideoPlayer } from 'expo-video';
import { useEffect, useState } from 'react';

/** What the video transport renders, fed by the player's events. */
export type VideoState = {
  playing: boolean;
  currentMs: number;
  durationMs: number;
  started: boolean;
};

type Settings = {
  loop: boolean;
  muted: boolean;
  rate: number;
  shiftPitch: boolean;
};

/**
 * Writes the transport settings on the native player. Kept outside the
 * component because the player is a mutable native handle, not React state.
 * The rate goes through `playbackRate`, which `expo-video` keeps across
 * source changes, unlike the DOM element of the web SDK.
 *
 * @param player - The `expo-video` player.
 * @param settings - Loop, mute, rate and pitch.
 */
export function applyVideoSettings(player: VideoPlayer, settings: Settings): void {
  player.loop = settings.loop;
  player.muted = settings.muted;
  player.playbackRate = settings.rate;
  player.preservesPitch = !settings.shiftPitch;
  player.timeUpdateEventInterval = 0.25;
}

/**
 * Subscribes to an `expo-video` player and mirrors what the controls need
 * into React state. `onEnded` and `onError` are read through the latest
 * props on each event.
 */
export function useVideoState(
  player: VideoPlayer,
  handlers: { onEnded?: () => void; onError?: (error: unknown) => void }
): VideoState {
  const [state, setState] = useState<VideoState>({ playing: false, currentMs: 0, durationMs: 0, started: false });
  const { onEnded, onError } = handlers;

  useEffect(() => {
    const subscriptions = [
      player.addListener('playingChange', ({ isPlaying }) =>
        setState((prev) => ({ ...prev, playing: isPlaying, started: prev.started || isPlaying }))
      ),
      player.addListener('timeUpdate', ({ currentTime }) =>
        setState((prev) => ({ ...prev, currentMs: currentTime * 1000 }))
      ),
      player.addListener('sourceLoad', ({ duration }) =>
        setState((prev) => ({ ...prev, durationMs: duration * 1000, currentMs: 0 }))
      ),
      player.addListener('playToEnd', () => onEnded?.()),
      player.addListener('statusChange', ({ status, error }) => {
        if (status === 'error') {
          onError?.(error);
        }
      }),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, [player, onEnded, onError]);

  return state;
}

/**
 * Seeks the native player to an absolute position.
 *
 * @param player - The `expo-video` player.
 * @param ms - Target position in milliseconds.
 */
export function seekVideo(player: VideoPlayer, ms: number): void {
  player.currentTime = ms / 1000;
}
