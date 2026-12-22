import type { ComponentRef, ReactNode, Ref } from 'react';
import { type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { clampNumber, roundLike } from '../internal/sliderMath';
import { StepperButton } from './StepperButton';
import { createStyles } from './styles.module';

/** Visual size of {@link StepperInput}. */
export type StepperInputSize = 'sm' | 'md' | 'lg';

/**
 * Props of {@link StepperInput}. Mirrors the web SDK `StepperInputProps`.
 *
 * Platform divergences: `className` becomes `style` (plus `testID`); the
 * React 19 `ref` prop targets the outer `View` instead of a `<div>`; the
 * default button names are the fixed PT-BR "Diminuir"/"Aumentar" of the web
 * catalog (not read from the `I18nProvider` catalog yet).
 */
export type StepperInputProps = {
  /** Current value (controlled, like the web SDK). */
  value: number;
  /** Fires with the new value, already clamped to `[min, max]`. */
  onChange: (value: number) => void;
  /** Lower bound. Default `0`. */
  min?: number;
  /** Upper bound. Default `Number.POSITIVE_INFINITY`. */
  max?: number;
  /** Increment per press. Default `1`. */
  step?: number;
  /** Visual size. Default `"md"`. */
  size?: StepperInputSize;
  /** Disables the whole control. */
  disabled?: boolean;
  /** Optional label rendered above; text-like values get the themed style. */
  label?: ReactNode;
  /** Optional formatter for the displayed value. */
  format?: (value: number) => string;
  /** Accessible names of the buttons. Default `Diminuir` / `Aumentar`. */
  labels?: { decrement: string; increment: string };
  style?: StyleProp<ViewStyle>;
  testID?: string;
  ref?: Ref<ComponentRef<typeof View>>;
};

/**
 * Numeric −/+ stepper, common in checkout quantity selectors and admin
 * forms. Rounds `value + delta` to the precision of `value` and `step` before
 * clamping to `[min, max]` (unlike the web SDK, which emits raw addition and
 * can drift on floats such as `0.1 + 0.2`); each button disables itself at
 * its bound. The value is a polite live region (`role="status"`,
 * `accessibilityLiveRegion` on Android), so the new number is announced after
 * each press.
 *
 * @example
 * <StepperInput value={qty} onChange={setQty} min={1} max={10} />
 *
 * @param props - {@link StepperInputProps}.
 * @returns The stepper.
 */
export function StepperInput({
  value,
  onChange,
  min = 0,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  size = 'md',
  disabled = false,
  label,
  format,
  labels = { decrement: 'Diminuir', increment: 'Aumentar' },
  style,
  testID,
  ref,
}: StepperInputProps) {
  const styles = useStyles(createStyles);
  const move = (delta: number): void => {
    if (!disabled) {
      onChange(clampNumber(roundLike(value + delta, value, step), min, max));
    }
  };

  return (
    <View ref={ref} testID={testID} style={[styles.wrapper, style]}>
      {renderTextChildren(label, styles.label)}
      <View style={[styles.row, disabled && styles.disabled]}>
        <StepperButton
          styles={styles}
          size={size}
          glyph="−"
          label={labels.decrement}
          disabled={disabled || value <= min}
          onPress={() => move(-step)}
        />
        <Text
          role="status"
          aria-live="polite"
          accessibilityLiveRegion="polite"
          style={[styles.value, styles[`text_${size}`]]}>
          {format ? format(value) : String(value)}
        </Text>
        <StepperButton
          styles={styles}
          size={size}
          glyph="+"
          label={labels.increment}
          disabled={disabled || value >= max}
          onPress={() => move(step)}
        />
      </View>
    </View>
  );
}
