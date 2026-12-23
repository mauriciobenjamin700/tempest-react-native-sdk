import { type StyleProp, View, type ViewStyle } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { useStyles } from '../../../hooks/useStyles';

import { adjustableProps } from '../internal/adjustableProps';
import { SliderFrame } from '../internal/SliderFrame';
import { percentOf, valueFromRatio } from '../internal/sliderMath';
import { useTrackGesture } from '../internal/useTrackGesture';
import { createStyles, SLIDER_THUMB_SIZE } from './styles.module';

/**
 * Props of {@link Slider}. Mirrors the web SDK `SliderProps`.
 *
 * Platform divergences: `className` becomes `style` (plus `testID`); there is
 * no `<input>`, so the thumb is a `View` with `accessibilityRole="adjustable"`.
 * The web SDK has no `marks` prop, so none is offered here. `required` and
 * `error` are native additions shared with `Select` and the other fields.
 */
export type SliderProps = {
  /** Current value (controlled, like the web SDK). */
  value: number;
  /** Called with the new value on every change. */
  onChange: (value: number) => void;
  /** Lower bound. Default `0`. */
  min?: number;
  /** Upper bound. Default `100`. */
  max?: number;
  /** Snapping step counted from `min`. Default `1`. */
  step?: number;
  /** Label above the track; also the accessible name fallback. */
  label?: string;
  /** Muted hint under the track. */
  helperText?: string;
  /** Error under the track: replaces `helperText`, tints the label and is the thumb's accessibility hint. */
  error?: string;
  /** Appends the required asterisk to the label. */
  required?: boolean;
  /** Disables touch, keys and accessibility actions, and dims the field. */
  disabled?: boolean;
  /** Formatter for the value badge and the announced value. Defaults to the raw number. */
  formatValue?: (value: number) => string;
  /**
   * Accessible name, for when the visible `label` block does not fit. Takes
   * precedence over `label`; without both the slider is named "Slider".
   */
  'aria-label'?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Single-thumb slider. Tap the track to jump, drag horizontally to scrub
 * (gesture-handler, see `useTrackGesture`); every value is snapped to `step`
 * and clamped to `[min, max]` before `onChange`, which only fires when the
 * value actually changes, like the `change` event of the web `<input>`.
 *
 * Accessibility: native screen readers adjust it with the `increment` /
 * `decrement` actions; on web it is a focusable `role="slider"` answering to
 * arrows, PageUp/PageDown and Home/End. For two thumbs use `RangeSlider`.
 *
 * @param props - {@link SliderProps}.
 * @returns The slider field.
 */
export function Slider({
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
}: SliderProps) {
  const styles = useStyles(createStyles);
  const scale = { min, max, step };
  const pct = percentOf(value, min, max);
  const valueText = formatValue?.(value) ?? String(value);

  const commit = (next: number): void => {
    if (next !== value) {
      onChange(next);
    }
  };
  const pick = (ratio: number): void => commit(valueFromRatio(ratio, scale));
  const track = useTrackGesture({
    disabled,
    inset: SLIDER_THUMB_SIZE / 2,
    onGrab: pick,
    onDrag: pick,
  });

  return (
    <SliderFrame
      styles={styles}
      label={label}
      valueText={valueText}
      helperText={helperText}
      error={error}
      required={required}
      style={style}
      testID={testID}>
      <GestureDetector gesture={track.gesture} touchAction="pan-y">
        <View
          onLayout={track.onLayout}
          style={[styles.field, disabled && styles.disabled]}
          {...adjustableProps({
            label: ariaLabel ?? label ?? 'Slider',
            value,
            scale,
            valueText,
            hint: error ?? helperText,
            disabled,
            onAdjust: commit,
          })}>
          <View style={styles.rail}>
            <View style={styles.track} />
            <View style={[styles.fill, { left: 0, width: `${pct}%` }]} />
            <View
              style={[styles.thumb, disabled && styles.thumbDisabled, { left: `${pct}%` }]}
            />
          </View>
        </View>
      </GestureDetector>
    </SliderFrame>
  );
}
