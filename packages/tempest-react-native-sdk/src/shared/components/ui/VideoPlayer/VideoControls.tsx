import type { ReactNode } from 'react';
import { Pressable, type PressableProps, Text, View } from 'react-native';

import { VIDEO_PLAYER_MESSAGES } from '../../../../services/i18n/messages/videoPlayer';
import type { TempestLocale } from '../../../../services/i18n/tempestLocale';
import { formatDuration } from '../../../../services/media/formatDuration';
import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { MediaIcon } from '../internal/MediaIcon';
import type { VideoPlayerLabels } from '../internal/mediaLabels';
import { useMediaLabels } from '../internal/mediaLocale';
import { MediaSeekBar } from '../internal/MediaSeekBar';
import { rateLabel } from './strings';
import { createStyles } from './styles.module';

/** Props of the control bar drawn under the video frame. */
export type VideoControlsProps = {
  locale: TempestLocale | undefined;
  labels: Partial<VideoPlayerLabels> | undefined;
  playing: boolean;
  muted: boolean;
  currentMs: number;
  totalMs: number;
  rate: number;
  showRate: boolean;
  showFullscreen: boolean;
  disabled: boolean;
  actions?: ReactNode;
  onToggle: () => void;
  onSeek: (ms: number) => void;
  onToggleMute: () => void;
  onNextRate: () => void;
  onFullscreen: () => void;
};

/**
 * Control row of `VideoPlayer`: play/pause, seek, time, mute, speed and full
 * screen. It sits under the frame, never over it, for the same reason as in
 * the web SDK: a bar with its own surface keeps theme contrast, controls over
 * arbitrary video pixels cannot.
 */
export function VideoControls(props: VideoControlsProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const { labels: strings, locale } = useMediaLabels<VideoPlayerLabels>(
    VIDEO_PLAYER_MESSAGES,
    'tempest.videoPlayer.',
    props.locale,
    props.labels
  );
  const seekable = Number.isFinite(props.totalMs) && props.totalMs > 0;
  const button = (label: string, onPress: () => void, extra?: PressableProps['style']) => ({
    accessibilityRole: 'button' as const,
    accessibilityLabel: label,
    accessibilityState: { disabled: props.disabled },
    disabled: props.disabled,
    onPress,
    style: ({ pressed }: { pressed: boolean }) => [
      styles.control,
      extra as never,
      pressed && styles.pressed,
      props.disabled && styles.disabled,
    ],
  });

  return (
    <View style={styles.bar}>
      <Pressable {...button(props.playing ? strings.pause : strings.play, props.onToggle, styles.primary)}>
        <MediaIcon name={props.playing ? 'pause' : 'play'} color={theme.colors.primaryOnSolid} size={16} />
      </Pressable>
      <MediaSeekBar
        value={Math.min(props.currentMs, seekable ? props.totalMs : 0)}
        max={seekable ? props.totalMs : 0}
        step={5000}
        label={strings.seek}
        valueText={`${formatDuration(props.currentMs)} / ${formatDuration(props.totalMs)}`}
        disabled={props.disabled}
        onSeek={props.onSeek}
      />
      <Text style={styles.text}>
        {formatDuration(props.currentMs)} / {formatDuration(props.totalMs)}
      </Text>
      <Pressable {...button(props.muted ? strings.unmute : strings.mute, props.onToggleMute)}>
        <MediaIcon name={props.muted ? 'muted' : 'volume'} color={theme.colors.text} />
      </Pressable>
      {props.showRate ? (
        <Pressable {...button(`${strings.rate}: ${rateLabel(props.rate, locale)}`, props.onNextRate)}>
          <Text style={styles.rate}>{rateLabel(props.rate, locale)}</Text>
        </Pressable>
      ) : null}
      {props.showFullscreen ? (
        <Pressable {...button(strings.enterFullscreen, props.onFullscreen)}>
          <MediaIcon name="fullscreen" color={theme.colors.text} />
        </Pressable>
      ) : null}
      {renderTextChildren(props.actions, styles.text)}
    </View>
  );
}
