import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { type ReactNode, useEffect, useRef } from 'react';
import { Pressable, type StyleProp, Text, View, type ViewProps, type ViewStyle } from 'react-native';

import { formatDuration } from '@/services/media';
import { useStyles, useTheme } from '@/shared/hooks';
import { renderTextChildren } from '@/shared/utils';

import { MediaIcon } from '../internal/MediaIcon';
import type { MediaLocale } from '../internal/mediaLocale';
import { MediaSeekBar } from '../internal/MediaSeekBar';
import { applyAudioLoop, resolveTotalMs } from './playerControl';
import { AUDIO_PLAYER_STRINGS } from './strings';
import { createStyles } from './styles.module';

/**
 * Props of {@link AudioPlayer}. Mirrors the web SDK `AudioPlayerProps`.
 *
 * Platform divergences: `src` takes what `expo-audio` plays (a URL, a local
 * `file://` URI such as a recording, or a `require()` asset) instead of a
 * `Blob`; on web a `blob:` URL string still works. `sinkId` is dropped (no
 * output-device selection in `expo-audio`). `onError` fires when the player
 * throws on play/seek, since `expo-audio` exposes no decode-error event.
 * `className` becomes `style`.
 */
export type AudioPlayerProps = Omit<ViewProps, 'style' | 'children'> & {
  /** What to play. `null` disables the transport. */
  src: string | number | null;
  /** Known length in ms; wins over the player's own value. */
  durationMs?: number;
  /** Start playing as soon as the source is loaded. Default `false`. */
  autoPlay?: boolean;
  /** Loop. Default `false`. */
  loop?: boolean;
  /** Locale of the labels. Default `"pt-BR"`. */
  locale?: MediaLocale;
  /** Rendered after the times — a download or delete button. Text is wrapped in `Text`. */
  actions?: ReactNode;
  /** Fired when playback reaches the end (not while looping). */
  onEnded?: () => void;
  /** Fired when play or seek throws. */
  onError?: (error: unknown) => void;
  /** Blocks the transport. */
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Playback transport for one clip: play/pause, a seek bar, elapsed and total
 * time, built on `expo-audio` (`useAudioPlayer` + `useAudioPlayerStatus`).
 *
 * @example
 * <AudioPlayer src={recording.uri} durationMs={recording.durationMs} />
 */
export function AudioPlayer({
  src,
  durationMs,
  autoPlay = false,
  loop = false,
  locale = 'pt-BR',
  actions,
  onEnded,
  onError,
  disabled = false,
  style,
  ...rest
}: AudioPlayerProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const strings = AUDIO_PLAYER_STRINGS[locale];
  const player = useAudioPlayer(src);
  const status = useAudioPlayerStatus(player);
  const autoPlayed = useRef(false);
  const totalMs = resolveTotalMs(durationMs, status.duration);
  const currentMs = status.currentTime * 1000;
  const seekable = Number.isFinite(totalMs) && totalMs > 0;
  const blocked = disabled || src === null;

  useEffect(() => {
    applyAudioLoop(player, loop);
  }, [player, loop]);

  useEffect(() => {
    autoPlayed.current = false;
  }, [src]);

  useEffect(() => {
    if (!autoPlay || !status.isLoaded || autoPlayed.current) {
      return;
    }
    autoPlayed.current = true;
    player.play();
  }, [autoPlay, status.isLoaded, player]);

  useEffect(() => {
    if (!status.didJustFinish || loop) {
      return;
    }
    void player.seekTo(0).catch(() => undefined);
    onEnded?.();
  }, [status.didJustFinish, loop, player, onEnded]);

  const toggle = (): void => {
    try {
      if (status.playing) {
        player.pause();
      } else {
        player.play();
      }
    } catch (error) {
      onError?.(error);
    }
  };

  const seek = (ms: number): void => {
    void player.seekTo(ms / 1000).catch((error: unknown) => onError?.(error));
  };

  const label = status.playing ? strings.pause : strings.play;

  return (
    <View style={[styles.player, style]} {...rest}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: blocked }}
        disabled={blocked}
        onPress={toggle}
        style={({ pressed }) => [styles.transport, pressed && styles.pressed, blocked && styles.disabled]}>
        <MediaIcon name={status.playing ? 'pause' : 'play'} color={theme.colors.accentText} size={16} />
      </Pressable>
      <MediaSeekBar
        value={Math.min(currentMs, seekable ? totalMs : 0)}
        max={seekable ? totalMs : 0}
        step={5000}
        label={strings.seek}
        valueText={`${formatDuration(currentMs)} / ${formatDuration(totalMs)}`}
        disabled={blocked}
        onSeek={seek}
      />
      <View style={styles.time}>
        <Text style={styles.timeText}>{formatDuration(currentMs)}</Text>
        <Text style={styles.timeText} aria-hidden>/</Text>
        <Text style={styles.timeText}>{formatDuration(totalMs)}</Text>
      </View>
      {actions ? <View style={styles.actions}>{renderTextChildren(actions, styles.timeText)}</View> : null}
    </View>
  );
}
