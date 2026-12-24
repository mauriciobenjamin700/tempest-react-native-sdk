import type { ReactNode } from 'react';
import { Pressable, type StyleProp, Text, View, type ViewProps, type ViewStyle } from 'react-native';

import { formatDuration } from '../../../../services/media/formatDuration';
import { requireExpoAudio } from '../../../../services/media/expoModules';
import { AUDIO_PLAYER_MESSAGES } from '../../../../services/i18n/messages/audioPlayer';
import type { TempestLocale } from '../../../../services/i18n/tempestLocale';
import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { MediaIcon } from '../internal/MediaIcon';
import type { AudioPlayerLabels } from '../internal/mediaLabels';
import { useMediaLabels } from '../internal/mediaLocale';
import { MediaSeekBar } from '../internal/MediaSeekBar';
import { resolveTotalMs } from './playerControl';
import { createStyles } from './styles.module';
import { useAudioPlayerEffects } from './useAudioPlayerEffects';

export type { AudioPlayerLabels };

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
  /** Language of the labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Overrides for the labels; they win over the catalog. */
  labels?: Partial<AudioPlayerLabels>;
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
 * `onEnded` fires on the rising edge of `didJustFinish` only and is read
 * through `useEffectEvent`, so an inline callback that changes identity on
 * every parent render never fires twice while the status still reports the
 * finish.
 *
 * @example
 * <AudioPlayer src={recording.uri} durationMs={recording.durationMs} />
 */
export function AudioPlayer({
  src,
  durationMs,
  autoPlay = false,
  loop = false,
  locale,
  labels,
  actions,
  onEnded,
  onError,
  disabled = false,
  style,
  ...rest
}: AudioPlayerProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const strings = useMediaLabels<AudioPlayerLabels>(AUDIO_PLAYER_MESSAGES, 'tempest.audioPlayer.', locale, labels).labels;
  const audio = requireExpoAudio();
  const player = audio.useAudioPlayer(src);
  const status = audio.useAudioPlayerStatus(player);
  const totalMs = resolveTotalMs(durationMs, status.duration);
  const currentMs = status.currentTime * 1000;
  const seekable = Number.isFinite(totalMs) && totalMs > 0;
  const blocked = disabled || src === null;

  useAudioPlayerEffects({ player, isLoaded: status.isLoaded, didJustFinish: status.didJustFinish, src, autoPlay, loop, onEnded });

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
        <MediaIcon name={status.playing ? 'pause' : 'play'} color={theme.colors.primaryOnSolid} size={16} />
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
