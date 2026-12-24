import type { ComponentRef, ReactNode, Ref } from 'react';
import { type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { STEPPER_INPUT_MESSAGES } from '../../../../services/i18n/messages/stepperInput';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { clampNumber, roundLike } from '../internal/sliderMath';
import { StepperButton } from './StepperButton';
import { createStyles } from './styles.module';

/** Visual size of {@link StepperInput}. */
export type StepperInputSize = 'sm' | 'md' | 'lg';

/**
 * Props of {@link StepperInput}. Mirrors the web SDK `StepperInputProps`.
 *
 * Platform divergences: `className` becomes `style` (plus `testID`); the
 * React 19 `ref` prop targets the outer `View` instead of a `<div>`; `locale`
 * is a native addition and `labels` may give only one of the two names. The
 * value formatter is `formatValue`, as on `Slider`/`RangeSlider`; the web
 * name `format` stays as a deprecated alias.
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
  /** Formatter for the displayed value, the name `Slider` and `RangeSlider` use. */
  formatValue?: (value: number) => string;
  /** @deprecated Use `formatValue`; this is the web `StepperInput` name. `formatValue` wins when both are set. */
  format?: (value: number) => string;
  /** Accessible names of the buttons; win over `tempest.stepper.decrement` / `.increment` (`Diminuir` / `Aumentar`). */
  labels?: { decrement?: string; increment?: string };
  /** Language of the button names. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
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
  formatValue,
  format,
  labels,
  locale,
  style,
  testID,
  ref,
}: StepperInputProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(STEPPER_INPUT_MESSAGES, locale);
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
          label={labels?.decrement ?? text.t('tempest.stepper.decrement')}
          disabled={disabled || value <= min}
          onPress={() => move(-step)}
        />
        <Text
          role="status"
          aria-live="polite"
          accessibilityLiveRegion="polite"
          style={[styles.value, styles[`text_${size}`]]}>
          {(formatValue ?? format)?.(value) ?? String(value)}
        </Text>
        <StepperButton
          styles={styles}
          size={size}
          glyph="+"
          label={labels?.increment ?? text.t('tempest.stepper.increment')}
          disabled={disabled || value >= max}
          onPress={() => move(step)}
        />
      </View>
    </View>
  );
}
