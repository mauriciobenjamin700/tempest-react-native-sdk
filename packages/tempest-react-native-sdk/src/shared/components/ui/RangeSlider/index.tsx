import { useRef } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { useStyles } from '../../../hooks/useStyles';

import { adjustableProps } from '../internal/adjustableProps';
import { SliderFrame } from '../internal/SliderFrame';
import { percentOf, valueFromRatio } from '../internal/sliderMath';
import { useTrackGesture } from '../internal/useTrackGesture';
import { createStyles, SLIDER_THUMB_SIZE } from '../Slider/styles.module';
import { grabThumb, moveThumb, type RangeThumb, type RangeValue } from './rangeMath';

export type { RangeValue } from './rangeMath';

/**
 * Props of {@link RangeSlider}. Mirrors the web SDK `RangeSliderProps`.
 *
 * Platform divergences: `className` becomes `style` (plus `testID`); the
 * thumb names are the fixed PT-BR defaults of the web catalog
 * (`"<name> (mínimo)"` / `"<name> (máximo)"`, or `"Mínimo"` / `"Máximo"`)
 * because the native SDK has no i18n catalog yet.
 */
export type RangeSliderProps = {
  /** Current `[low, high]` pair (controlled, like the web SDK). */
  value: RangeValue;
  /** Called with the new pair; the thumbs never cross. */
  onChange: (value: RangeValue) => void;
  /** Lower bound. Default `0`. */
  min?: number;
  /** Upper bound. Default `100`. */
  max?: number;
  /** Snapping step counted from `min`. Default `1`. */
  step?: number;
  /** Label above the track; also the base of the thumb names. */
  label?: string;
  /** Muted hint under the track. */
  helperText?: string;
  /** Disables touch, keys and accessibility actions, and dims the field. */
  disabled?: boolean;
  /** Formatter for the value badge. Defaults to `low – high`. */
  formatValue?: (value: RangeValue) => string;
  /** Accessible name of the pair; each thumb gets it with a min/max suffix. Wins over `label`. */
  'aria-label'?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Dual-thumb range slider. A tap or a drag moves the thumb nearest to the
 * touch (see `grabThumb` / `nearestThumb`) and keeps it for the whole drag;
 * when both thumbs overlap the touch, the thumb is picked once the drag leaves
 * that value. `low` is capped at `high` and `high` floored at `low`.
 *
 * Each thumb is its own adjustable element (`increment`/`decrement` on native,
 * focusable `role="slider"` with arrows/PageUp/PageDown/Home/End on web)
 * announcing its own raw value.
 *
 * @param props - {@link RangeSliderProps}.
 * @returns The range slider field.
 */
export function RangeSlider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  helperText,
  disabled = false,
  formatValue,
  'aria-label': ariaLabel,
  style,
  testID,
}: RangeSliderProps) {
  const styles = useStyles(createStyles);
  const active = useRef<RangeThumb | null>(null);
  const [low, high] = value;
  const scale = { min, max, step };
  const lowPct = percentOf(low, min, max);
  const highPct = percentOf(high, min, max);
  const name = ariaLabel ?? label;

  const commit = (thumb: RangeThumb, next: number): void => {
    const pair = moveThumb(thumb, next, value);
    if (pair[0] !== low || pair[1] !== high) {
      onChange(pair);
    }
  };
  const drag = (ratio: number): void => {
    const target = valueFromRatio(ratio, scale);
    const thumb = (active.current ??= grabThumb(target, value));
    if (thumb) commit(thumb, target);
  };
  const track = useTrackGesture({
    disabled,
    inset: SLIDER_THUMB_SIZE / 2,
    onGrab: (ratio) => {
      active.current = null;
      drag(ratio);
    },
    onDrag: drag,
  });

  const thumbStyle = [styles.thumb, disabled && styles.thumbDisabled];

  return (
    <SliderFrame
      styles={styles}
      label={label}
      valueText={formatValue?.(value) ?? `${low} – ${high}`}
      helperText={helperText}
      style={style}
      testID={testID}>
      <GestureDetector gesture={track.gesture} touchAction="pan-y">
        <View onLayout={track.onLayout} style={[styles.field, disabled && styles.disabled]}>
          <View style={styles.rail}>
            <View style={styles.track} />
            <View style={[styles.fill, { left: `${lowPct}%`, right: `${100 - highPct}%` }]} />
            <View
              style={[thumbStyle, { left: `${lowPct}%` }]}
              {...adjustableProps({
                label: name ? `${name} (mínimo)` : 'Mínimo',
                value: low,
                scale,
                upper: high,
                valueText: String(low),
                disabled,
                onAdjust: (next) => commit('low', next),
              })}
            />
            <View
              style={[thumbStyle, { left: `${highPct}%` }]}
              {...adjustableProps({
                label: name ? `${name} (máximo)` : 'Máximo',
                value: high,
                scale,
                lower: low,
                valueText: String(high),
                disabled,
                onAdjust: (next) => commit('high', next),
              })}
            />
          </View>
        </View>
      </GestureDetector>
    </SliderFrame>
  );
}
