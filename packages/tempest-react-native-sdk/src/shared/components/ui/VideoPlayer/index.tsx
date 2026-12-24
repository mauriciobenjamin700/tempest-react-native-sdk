import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Image, type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';
import { requireExpoVideo } from '../../../../services/media/expoModules';
import { useStyles } from '../../../hooks/useStyles';

import type { VideoPlayerLabels } from '../internal/mediaLabels';
import { useControllableState } from '../internal/useControllableState';
import { DEFAULT_PLAYBACK_RATES, nextRate } from './strings';
import { createStyles } from './styles.module';
import { applyVideoSettings, seekVideo, useVideoState } from './useVideoState';
import { VideoControls } from './VideoControls';

export { DEFAULT_PLAYBACK_RATES };
export type { VideoPlayerLabels };

/**
 * Props of {@link VideoPlayer}. Mirrors the web SDK `VideoPlayerProps`.
 *
 * Platform divergences: `src` takes what `expo-video` plays (URL, local
 * `file://` URI or `require()` asset) instead of a `Blob`. `tracks` is
 * dropped: `expo-video` only exposes subtitle tracks embedded in the stream
 * (HLS), never external WebVTT files. There is no volume slider, only mute,
 * because phones control volume with hardware keys. The speed control cycles
 * through `rates` on press instead of opening a `<select>`. `fullscreen`
 * opens the native full-screen player of `VideoView`. `className` becomes
 * `style`. As in the web SDK, `muted` is only the initial value: the viewer
 * owns mute afterwards, and changing the prop later has no effect.
 */
export type VideoPlayerProps = Omit<ViewProps, 'style' | 'children'> & {
  /** What to play. `null` disables the transport. */
  src: string | number | null;
  /** Known length in ms; wins over the player's own value. */
  durationMs?: number;
  /** Still shown until playback starts. */
  poster?: string;
  /** Frame shape, `width / height`. Default `16 / 9`. */
  aspectRatio?: number;
  /** Playback rate. Controlled when passed with `onRateChange`. */
  rate?: number;
  /** Presets the speed control cycles through. `[]` hides it. */
  rates?: readonly number[];
  /** Called with the rate the viewer picked. */
  onRateChange?: (rate: number) => void;
  /** Let the pitch rise with the rate. Default `false`. */
  shiftPitch?: boolean;
  /** Offer the full-screen button. Default `true`. */
  fullscreen?: boolean;
  /** Start playing as soon as `src` is ready. Default `false`. */
  autoPlay?: boolean;
  /** Loop. Default `false`. */
  loop?: boolean;
  /** Start muted. Initial value only; later changes are ignored. Default `false`. */
  muted?: boolean;
  /** Language of the labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Overrides for the labels; they win over the catalog. */
  labels?: Partial<VideoPlayerLabels>;
  /** Rendered at the end of the control row. Text is wrapped in `Text`. */
  actions?: ReactNode;
  /** Fired when playback reaches the end. */
  onEnded?: () => void;
  /** Fired when the player reports an error. */
  onError?: (error: unknown) => void;
  /** No `src` yet, or playback not allowed. */
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Playback transport for one video on `expo-video`: play/pause, seek, mute,
 * speed and full screen, in a themed bar under the frame.
 *
 * @example
 * <VideoPlayer src="https://cdn.example/intro.mp4" poster={thumb} />
 */
export function VideoPlayer({
  src,
  durationMs,
  poster,
  aspectRatio = 16 / 9,
  rate: rateProp,
  rates = DEFAULT_PLAYBACK_RATES,
  onRateChange,
  shiftPitch = false,
  fullscreen = true,
  autoPlay = false,
  loop = false,
  muted: mutedProp = false,
  locale,
  labels,
  actions,
  onEnded,
  onError,
  disabled = false,
  style,
  ...rest
}: VideoPlayerProps) {
  const styles = useStyles(createStyles);
  const video = requireExpoVideo();
  const player = video.useVideoPlayer(src);
  const state = useVideoState(player, src, { onEnded, onError });
  const viewRef = useRef<InstanceType<typeof video.VideoView>>(null);
  const [muted, setMuted] = useState(mutedProp);
  const [rate, setRate] = useControllableState(rateProp, 1, onRateChange);
  const blocked = disabled || src === null;
  const totalMs = durationMs !== undefined && Number.isFinite(durationMs) ? durationMs : state.durationMs || Number.POSITIVE_INFINITY;

  useEffect(() => {
    applyVideoSettings(player, { loop, muted, rate, shiftPitch });
  }, [player, loop, muted, rate, shiftPitch]);

  useEffect(() => {
    if (autoPlay && src !== null) {
      player.play();
    }
  }, [autoPlay, player, src]);

  const toggle = (): void => (state.playing ? player.pause() : player.play());

  return (
    <View style={[styles.player, style]} {...rest}>
      <View style={[styles.frame, { aspectRatio }]} aria-hidden>
        <video.VideoView ref={viewRef} player={player} nativeControls={false} contentFit="contain" style={styles.video} />
        {poster && !state.started ? <Image source={{ uri: poster }} resizeMode="cover" style={styles.poster} /> : null}
      </View>
      <VideoControls
        locale={locale}
        labels={labels}
        playing={state.playing}
        muted={muted}
        currentMs={state.currentMs}
        totalMs={totalMs}
        rate={rate}
        showRate={rates.length > 0}
        showFullscreen={fullscreen}
        disabled={blocked}
        actions={actions}
        onToggle={toggle}
        onSeek={(ms) => seekVideo(player, ms)}
        onToggleMute={() => setMuted((value) => !value)}
        onNextRate={() => setRate(nextRate(rates, rate))}
        onFullscreen={() => void viewRef.current?.enterFullscreen()}
      />
    </View>
  );
}
