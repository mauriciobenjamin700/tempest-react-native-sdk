import type { VideoPlayer } from 'expo-video';
import { useEffect, useEffectEvent, useState } from 'react';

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

const INITIAL_STATE: VideoState = { playing: false, currentMs: 0, durationMs: 0, started: false };

/**
 * Subscribes to an `expo-video` player and mirrors what the controls need
 * into React state. The listeners are attached once per player: `onEnded`
 * and `onError` are read through `useEffectEvent`, so inline handlers do not
 * resubscribe on every render (a `timeUpdate` re-renders every 250 ms).
 * `useVideoPlayer` keeps the same player when `src` changes and swaps the
 * source in place, so the state is reset on a new `src` to bring the poster
 * and the Play label back.
 */
export function useVideoState(
  player: VideoPlayer,
  src: string | number | null,
  handlers: { onEnded?: () => void; onError?: (error: unknown) => void }
): VideoState {
  const [state, setState] = useState<VideoState>(INITIAL_STATE);
  const [stateSrc, setStateSrc] = useState(src);
  if (stateSrc !== src) {
    setStateSrc(src);
    setState(INITIAL_STATE);
  }
  const handleEnded = useEffectEvent(() => handlers.onEnded?.());
  const handleError = useEffectEvent((error: unknown) => handlers.onError?.(error));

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
      player.addListener('playToEnd', () => handleEnded()),
      player.addListener('statusChange', ({ status, error }) => {
        if (status === 'error') {
          handleError(error);
        }
      }),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, [player]);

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
