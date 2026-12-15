import type { AudioPlayer } from 'expo-audio';
import { useEffect, useEffectEvent, useRef } from 'react';

import { applyAudioLoop } from './playerControl';

type Options = {
  player: AudioPlayer;
  isLoaded: boolean;
  didJustFinish: boolean;
  src: string | number | null;
  autoPlay: boolean;
  loop: boolean;
  onEnded?: () => void;
};

/**
 * Side effects of `AudioPlayer` on the native player: `loop`, the one-shot
 * `autoPlay` per source and the end of playback.
 *
 * `onEnded` fires on the rising edge of `didJustFinish` only and is read
 * through `useEffectEvent`. The status keeps `didJustFinish` true until the
 * next status update, so an inline callback that changes identity on every
 * parent render would otherwise fire (and rewind) again in that window.
 */
export function useAudioPlayerEffects({ player, isLoaded, didJustFinish, src, autoPlay, loop, onEnded }: Options): void {
  const autoPlayed = useRef(false);
  const finished = didJustFinish && !loop;

  useEffect(() => {
    applyAudioLoop(player, loop);
  }, [player, loop]);

  useEffect(() => {
    autoPlayed.current = false;
  }, [src]);

  useEffect(() => {
    if (!autoPlay || !isLoaded || autoPlayed.current) {
      return;
    }
    autoPlayed.current = true;
    player.play();
  }, [autoPlay, isLoaded, player]);

  const handleEnded = useEffectEvent(() => {
    void player.seekTo(0).catch(() => undefined);
    onEnded?.();
  });

  useEffect(() => {
    if (finished) {
      handleEnded();
    }
  }, [finished]);
}
