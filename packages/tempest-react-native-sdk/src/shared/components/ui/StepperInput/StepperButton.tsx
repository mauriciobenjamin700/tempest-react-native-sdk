import { Pressable, Text } from 'react-native';

import type { StepperInputSize } from './index';
import type { createStyles } from './styles.module';

/** Props of {@link StepperButton}. */
export type StepperButtonProps = {
  styles: ReturnType<typeof createStyles>;
  size: StepperInputSize;
  /** Visible glyph (`−` or `+`). */
  glyph: string;
  /** Accessible name; the glyph alone is not announced meaningfully. */
  label: string;
  disabled: boolean;
  onPress: () => void;
};

/**
 * One of the two square `StepperInput` buttons. Exposes `role="button"`
 * with `aria-disabled`, and darkens while pressed like the web `:hover`.
 *
 * @param props - {@link StepperButtonProps}.
 * @returns The button.
 */
export function StepperButton({
  styles,
  size,
  glyph,
  label,
  disabled,
  onPress,
}: StepperButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[`button_${size}`],
        pressed && !disabled && styles.buttonPressed,
      ]}>
      <Text
        style={[styles.glyph, styles[`text_${size}`], disabled && styles.glyphDisabled]}>
        {glyph}
      </Text>
    </Pressable>
  );
}
