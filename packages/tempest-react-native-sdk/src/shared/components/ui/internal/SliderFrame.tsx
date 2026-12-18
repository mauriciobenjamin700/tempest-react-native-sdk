import type { ReactNode } from 'react';
import { type StyleProp, Text, View, type ViewStyle } from 'react-native';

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
  /** Outer style (replaces `className`). */
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** The track. */
  children: ReactNode;
};

/**
 * Label row, track slot and helper text shared by `Slider` and
 * `RangeSlider`, matching the web SDK markup: the value badge is part of the
 * label row, so it is hidden when there is no `label`.
 *
 * @param props - {@link SliderFrameProps}.
 * @returns The framed field.
 */
export function SliderFrame({
  styles,
  label,
  valueText,
  helperText,
  style,
  testID,
  children,
}: SliderFrameProps) {
  return (
    <View testID={testID} style={[styles.wrapper, style]}>
      {label ? (
        <View style={styles.labelRow}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value}>{valueText}</Text>
        </View>
      ) : null}
      {children}
      {helperText ? <Text style={styles.helper}>{helperText}</Text> : null}
    </View>
  );
}
