import type { ReactNode } from 'react';
import { type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { ErrorText } from '../ErrorText';
import { Label } from '../Label';
import type { SliderStyles } from '../Slider/styles.module';

/** Props of {@link SliderFrame}. */
export type SliderFrameProps = {
  /** Styles from the Slider `createStyles`, resolved by the caller. */
  styles: SliderStyles;
  /** Label shown above the track; the value badge only renders with it. */
  label?: string;
  /** Formatted value for the badge next to the label. */
  valueText: string;
  /** Muted hint under the track. */
  helperText?: string;
  /** Error under the track; replaces `helperText` and turns the label red. */
  error?: string;
  /** Appends the required asterisk to the label. */
  required?: boolean;
  /** Outer style (replaces `className`). */
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** The track. */
  children: ReactNode;
};

/**
 * Label row, track slot and helper text shared by `Slider` and
 * `RangeSlider`, matching the web SDK markup: the value badge is part of the
 * label row, so it is hidden when there is no `label`. The label is a
 * {@link Label} (asterisk when `required`, error tone with `error`), and the
 * error is an {@link ErrorText} alert in place of the helper text, like the
 * form pickers' `FieldFrame`.
 *
 * @param props - {@link SliderFrameProps}.
 * @returns The framed field.
 */
export function SliderFrame({
  styles,
  label,
  valueText,
  helperText,
  error,
  required = false,
  style,
  testID,
  children,
}: SliderFrameProps) {
  return (
    <View testID={testID} style={[styles.wrapper, style]}>
      {label ? (
        <View style={styles.labelRow}>
          <Label required={required} tone={error ? 'error' : 'default'}>
            {label}
          </Label>
          <Text style={styles.value}>{valueText}</Text>
        </View>
      ) : null}
      {children}
      {error ? (
        <ErrorText>{error}</ErrorText>
      ) : helperText ? (
        <Text style={styles.helper}>{helperText}</Text>
      ) : null}
    </View>
  );
}
