import type { ReactNode } from 'react';
import {
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { ChoiceLabel } from '../internal/ChoiceLabel';
import { choiceA11yProps } from '../internal/choiceA11yProps';
import { spaceKeyProps } from '../internal/spaceKeyProps';
import { useControllableState } from '../internal/useControllableState';
import { createStyles } from './styles.module';

/**
 * Props of {@link Checkbox}. Mirrors the web SDK `CheckboxProps`.
 *
 * Platform divergences from the web SDK:
 * - `onChange` receives the next `checked` boolean instead of a DOM `ChangeEvent`.
 * - `className` / `wrapperClassName` become a single `style` applied to the row.
 * - Native `<input>` attributes (`name`, `value`, `required`, `ref`) are not
 *   available; the remaining `Pressable` props are forwarded.
 */
export type CheckboxProps = Omit<
  PressableProps,
  'style' | 'children' | 'onPress' | 'disabled' | 'onChange'
> & {
  /** Main text (or node) shown next to the box. */
  label?: ReactNode;
  /** Secondary text shown under the label. */
  description?: ReactNode;
  /** Render the box in the indeterminate state regardless of `checked`. */
  indeterminate?: boolean;
  /** Controlled checked state. */
  checked?: boolean;
  /** Initial checked state for the uncontrolled mode. Default `false`. */
  defaultChecked?: boolean;
  /** Called with the next checked state when the user toggles the box. */
  onChange?: (checked: boolean) => void;
  /** Disables interaction and dims the control. */
  disabled?: boolean;
  /** Style of the outer row (replaces `wrapperClassName`). */
  style?: StyleProp<ViewStyle>;
};

/**
 * Accessible checkbox. Supports a tri-state via `indeterminate` and pairs the
 * box with a label/description column for forms. Works controlled (`checked` +
 * `onChange`) or uncontrolled (`defaultChecked`).
 *
 * Exposes `role="checkbox"` with `aria-checked` (`"mixed"` when
 * indeterminate), which React Native maps to the native accessibility state
 * and react-native-web renders as ARIA. On web, Space toggles it like the
 * native `<input>` (see `spaceKeyProps`).
 *
 * @param props - {@link CheckboxProps}.
 * @returns The checkbox row.
 */
export function Checkbox({
  label,
  description,
  indeterminate = false,
  checked,
  defaultChecked = false,
  onChange,
  disabled = false,
  style,
  accessibilityLabel,
  accessibilityHint,
  onKeyDown,
  ...rest
}: CheckboxProps) {
  const styles = useStyles(createStyles);
  const [isChecked, setChecked] = useControllableState(
    checked,
    defaultChecked,
    onChange
  );
  const active = isChecked || indeterminate;
  const toggle = (): void => setChecked(!isChecked);

  return (
    <Pressable
      accessibilityRole="checkbox"
      {...choiceA11yProps(
        { label, description, accessibilityLabel, accessibilityHint },
        Platform.OS
      )}
      aria-checked={indeterminate ? 'mixed' : isChecked}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={toggle}
      {...spaceKeyProps(toggle, disabled, onKeyDown)}
      style={[styles.wrapper, disabled && styles.disabled, style]}
      {...rest}>
      <View style={[styles.box, active && styles.boxActive]}>
        {indeterminate ? (
          <View testID="checkbox-dash" style={styles.dash} />
        ) : isChecked ? (
          <View testID="checkbox-check" style={styles.check} />
        ) : null}
      </View>
      <ChoiceLabel label={label} description={description} />
    </Pressable>
  );
}
