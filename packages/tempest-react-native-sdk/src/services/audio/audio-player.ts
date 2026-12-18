import { createAudioPlayer as createExpoAudioPlayer, type AudioPlayer, type AudioSource } from 'expo-audio';

/** Options of {@link AudioPlayerHandle.play}, {@link playAudio}. */
export interface PlayAudioOptions {
  /** Volume between 0 and 1. Default: 1. */
  volume?: number;
  /** Loop the clip. Default: false. */
  loop?: boolean;
  /** Begin playback immediately. Default: true. */
  autoplay?: boolean;
  /** Stop the previous clip managed by this player. Default: false. */
  stopPrevious?: boolean;
  /**
   * Accepted for API parity with the web SDK and ignored: Android and iOS route
   * audio through the OS (speaker, headset, Bluetooth), with no per-clip sink.
   */
  sinkId?: string;
  /** Fired when playback ends naturally. */
  onEnded?: () => void;
  /** Fired on playback error. */
  onError?: (error: unknown) => void;
}

/** Imperative handle over one "current" clip. */
export interface AudioPlayerHandle {
  /**
   * Play `src` (a URL, a local `file://` URI or a `require()`d asset). Resolves with
   * the underlying `expo-audio` player, or `null` when creating or starting it failed.
   * The player is released once it finishes (when not looping), so do not replay it.
   */
  play: (src: AudioSource, options?: PlayAudioOptions) => Promise<AudioPlayer | null>;
  /** Stop the currently-playing clip and rewind it. */
  stop: () => void;
  /** Currently playing `expo-audio` player, or `null`. */
  current: () => AudioPlayer | null;
  /**
   * Native addition: stop and release every clip this handle still holds
   * (overlapping and looping ones included). The handle stays usable.
   */
  dispose: () => void;
}

/**
 * Create an isolated audio player that tracks a single "current" clip, on
 * `expo-audio` (Android, iOS, web).
 *
 * Divergence from the web SDK: `play` resolves with an `expo-audio` `AudioPlayer`
 * instead of an `HTMLAudioElement`, `sinkId` is ignored, and the handle has a
 * `dispose()`. Players made by `createAudioPlayer` are not garbage-collected by
 * `expo-audio`, so every clip is released with `remove()` (and its status
 * listener removed) when it finishes without looping, when `stopPrevious`
 * replaces it, or on `dispose()`. A looping clip lives until `stopPrevious` or
 * `dispose()`.
 *
 * @returns The handle.
 */
export function createAudioPlayer(): AudioPlayerHandle {
  let current: AudioPlayer | null = null;
  const live = new Map<AudioPlayer, { remove: () => void }>();

  function release(player: AudioPlayer): void {
    const subscription = live.get(player);
    live.delete(player);
    if (current === player) current = null;
    try {
      subscription?.remove();
      player.pause();
      player.remove();
    } catch {
      return;
    }
  }

  async function play(
    src: AudioSource,
    { volume = 1, loop = false, autoplay = true, stopPrevious = false, onEnded, onError }: PlayAudioOptions = {},
  ): Promise<AudioPlayer | null> {
    try {
      if (stopPrevious && current) release(current);
      const player = createExpoAudioPlayer(src);
      player.volume = Math.max(0, Math.min(1, volume));
      player.loop = loop;
      const subscription = player.addListener('playbackStatusUpdate', (status) => {
        if (!status.didJustFinish || player.loop) return;
        release(player);
        onEnded?.();
      });
      live.set(player, subscription);
      current = player;
      if (autoplay) player.play();
      return player;
    } catch (error) {
      onError?.(error);
      return null;
    }
  }

  function stop(): void {
    if (!current) return;
    current.pause();
    void current.seekTo(0).catch(() => undefined);
  }

  function dispose(): void {
    for (const player of Array.from(live.keys())) release(player);
  }

  return { play, stop, current: () => current, dispose };
}

let defaultPlayer: AudioPlayerHandle | null = null;

function getDefaultPlayer(): AudioPlayerHandle {
  if (!defaultPlayer) defaultPlayer = createAudioPlayer();
  return defaultPlayer;
}

/**
 * Play a one-off sound on a shared {@link AudioPlayerHandle}. Build a dedicated
 * player with {@link createAudioPlayer} for several simultaneous channels.
 *
 * @param src - URL, local URI or `require()`d asset.
 * @param options - See {@link PlayAudioOptions}.
 * @returns The `expo-audio` player, or `null` on failure.
 */
export async function playAudio(src: AudioSource, options?: PlayAudioOptions): Promise<AudioPlayer | null> {
  return getDefaultPlayer().play(src, options);
}

/** Stop the clip currently playing on the shared default player. */
export function stopAudio(): void {
  getDefaultPlayer().stop();
}
