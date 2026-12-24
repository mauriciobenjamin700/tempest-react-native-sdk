import type { ReactNode } from 'react';
import { Pressable, type StyleProp, Text, View, type ViewProps, type ViewStyle } from 'react-native';

import { AUDIO_RECORDER_MESSAGES } from '../../../../services/i18n/messages/audioRecorder';
import type { TempestLocale } from '../../../../services/i18n/tempestLocale';
import type { PermissionPromptSetting } from '../../../../services/permissions/promptTypes';
import { formatDuration } from '../../../../services/media/formatDuration';
import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { AudioPlayer } from '../AudioPlayer';
import { MediaIcon } from '../internal/MediaIcon';
import type { AudioRecorderLabels } from '../internal/mediaLabels';
import { useMediaLabels } from '../internal/mediaLocale';
import type { AudioRecording } from './recording';
import { createStyles } from './styles.module';
import { type RecorderPhase, useRecorderController } from './useRecorderController';

export type { AudioRecorderLabels, AudioRecording };

/**
 * Props of {@link AudioRecorder}. Mirrors the web SDK `AudioRecorderProps`.
 *
 * Platform divergences: the recording is a file (`uri`), not a `Blob`.
 * `deviceId` is dropped (`expo-audio` picks the input), and so are `format` /
 * `wavOptions`: there is no WAV encoder here, so the output is always the
 * native AAC/M4A (WebM on web). `className` becomes `style`.
 */
export type AudioRecorderProps = Omit<ViewProps, 'style' | 'children'> & {
  /** Called once a recording is finished — on stop and at `maxDurationMs`. */
  onRecorded?: (recording: AudioRecording) => void;
  /** Stop automatically after this long. */
  maxDurationMs?: number;
  /** Target bitrate in bits per second. */
  audioBitsPerSecond?: number;
  /** Offer playback before handing the recording over. Default `true`. */
  review?: boolean;
  /** Language of the labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Overrides for the labels; they win over the catalog. */
  labels?: Partial<AudioRecorderLabels>;
  /** Rendered under the controls. Text is wrapped in `Text`. */
  footer?: ReactNode;
  /** Recorder failure (prepare, record or stop threw). */
  onError?: (error: unknown) => void;
  /** Native addition: styled pre-permission prompt on Record (`true` or options; needs a `ModalsProvider`). */
  permissionPrompt?: PermissionPromptSetting;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

function statusText(phase: RecorderPhase, hasResult: boolean, strings: AudioRecorderLabels): string {
  if (phase === 'requesting') return strings.asking;
  if (phase === 'denied') return strings.denied;
  if (phase === 'recording') return strings.recording;
  if (phase === 'paused') return strings.paused;
  return hasResult ? '' : strings.idleHint;
}

/**
 * Records a voice note with `expo-audio`: one button to start, a live level
 * meter (from metering), a clock and a playback review before the audio
 * leaves the component. The microphone permission is asked on the first
 * press of Record.
 *
 * @example
 * <AudioRecorder maxDurationMs={120_000} onRecorded={({ uri }) => upload(uri)} />
 */
export function AudioRecorder({
  onRecorded,
  maxDurationMs,
  audioBitsPerSecond,
  review = true,
  locale,
  labels,
  footer,
  onError,
  permissionPrompt,
  disabled = false,
  style,
  ...rest
}: AudioRecorderProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const strings = useMediaLabels<AudioRecorderLabels>(AUDIO_RECORDER_MESSAGES, 'tempest.audioRecorder.', locale, labels).labels;
  const rec = useRecorderController({ maxDurationMs, audioBitsPerSecond, onRecorded, onError, permissionPrompt });
  const busy = rec.phase === 'recording' || rec.phase === 'paused';
  const blocked = disabled || rec.phase === 'denied' || rec.phase === 'requesting';
  const startLabel = rec.result ? strings.retake : strings.record;
  const pressableStyle = (extra: StyleProp<ViewStyle>, off = false) =>
    ({ pressed }: { pressed: boolean }) => [styles.button, extra, pressed && styles.pressed, off && styles.disabled];

  return (
    <View style={[styles.recorder, style]} {...rest}>
      <View style={styles.row}>
        {!busy ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={startLabel}
            accessibilityState={{ disabled: blocked }}
            disabled={blocked}
            onPress={() => void rec.begin()}
            style={pressableStyle(null, blocked)}>
            <MediaIcon name={rec.result ? 'retake' : 'mic'} color={theme.colors.primaryOnSolid} size={16} />
            <Text style={styles.buttonText}>{startLabel}</Text>
          </Pressable>
        ) : (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.stop}
              onPress={() => void rec.stop()}
              style={pressableStyle(styles.stop)}>
              <MediaIcon name="stop" color={theme.colors.dangerOnSolid} size={14} />
              <Text style={[styles.buttonText, styles.stopText]}>{strings.stop}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={rec.phase === 'paused' ? strings.resume : strings.pause}
              onPress={rec.phase === 'paused' ? rec.resume : rec.pause}
              style={pressableStyle(styles.secondary)}>
              <MediaIcon name={rec.phase === 'paused' ? 'play' : 'pause'} color={theme.colors.text} size={14} />
            </Pressable>
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={strings.level}
              accessibilityValue={{ min: 0, max: 100, now: Math.round(rec.level * 100) }}
              style={styles.meter}>
              <View style={[styles.meterFill, { width: `${rec.level * 100}%` }]} />
            </View>
          </>
        )}
        <Text style={styles.clock}>
          {formatDuration(busy ? rec.durationMs : (rec.result?.durationMs ?? 0))}
          {maxDurationMs !== undefined ? <Text style={styles.max}> / {formatDuration(maxDurationMs)}</Text> : null}
        </Text>
      </View>
      <Text role="status" accessibilityLiveRegion="polite" style={styles.status}>
        {statusText(rec.phase, rec.result !== null, strings)}
      </Text>
      {review && rec.result ? (
        <AudioPlayer src={rec.result.uri} durationMs={rec.result.durationMs} locale={locale} onError={onError} />
      ) : null}
      {renderTextChildren(footer, styles.status)}
    </View>
  );
}
