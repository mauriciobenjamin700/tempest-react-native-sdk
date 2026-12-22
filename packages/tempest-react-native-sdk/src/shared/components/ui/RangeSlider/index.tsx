import { useRef } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { useStyles } from '../../../hooks/useStyles';
import { RANGE_SLIDER_MESSAGES } from '../../../../services/i18n/messages/rangeSlider';
import { useTempestText } from '../../../../services/i18n/useTempestText';

import { adjustableProps } from '../internal/adjustableProps';
import { SliderFrame } from '../internal/SliderFrame';
import { percentOf, valueFromRatio } from '../internal/sliderMath';
import { useTrackGesture } from '../internal/useTrackGesture';
import { createStyles, SLIDER_THUMB_SIZE } from '../Slider/styles.module';
import { grabThumb, moveThumb, type RangeThumb } from './rangeMath';
import type { RangeSliderProps } from './types';

export type { RangeValue } from './rangeMath';
export type { RangeSliderProps } from './types';

/**
 * Dual-thumb range slider. A tap or drag moves the thumb nearest to the touch
 * (`grabThumb`) for the whole drag; on overlap the thumb is picked once the
 * drag leaves that value. `low` is capped at `high`, `high` floored at `low`.
 * Each thumb is its own adjustable element (`increment`/`decrement` on native,
 * `role="slider"` with arrows/PageUp/PageDown/Home/End on web).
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
  error,
  required,
  disabled = false,
  formatValue,
  'aria-label': ariaLabel,
  style,
  testID,
  locale,
}: RangeSliderProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(RANGE_SLIDER_MESSAGES, locale);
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
  const hint = error ?? helperText;

  return (
    <SliderFrame
      styles={styles}
      label={label}
      valueText={formatValue?.(value) ?? `${low} – ${high}`}
      helperText={helperText}
      error={error}
      required={required}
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
                label: name ? text.t('tempest.rangeSlider.namedMin', { name }) : text.t('tempest.rangeSlider.min'),
                value: low,
                scale,
                upper: high,
                valueText: String(low),
                hint,
                disabled,
                onAdjust: (next) => commit('low', next),
              })}
            />
            <View
              style={[thumbStyle, { left: `${highPct}%` }]}
              {...adjustableProps({
                label: name ? text.t('tempest.rangeSlider.namedMax', { name }) : text.t('tempest.rangeSlider.max'),
                value: high,
                scale,
                lower: low,
                valueText: String(high),
                hint,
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
