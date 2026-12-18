import { type ReactNode, useContext } from 'react';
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
import { RadioGroupContext } from './context';
import { createStyles } from './styles.module';

export { RadioGroup, type RadioGroupProps } from './RadioGroup';

/**
 * Props of {@link Radio}. Mirrors the web SDK `RadioProps`.
 *
 * Platform divergences: `onChange` receives the radio `value` (fired when it
 * becomes selected) instead of a DOM `ChangeEvent`; `className` /
 * `wrapperClassName` become `style`; `name` is kept only as metadata since
 * there is no native form to submit.
 */
export type RadioProps = Omit<
  PressableProps,
  'style' | 'children' | 'onPress' | 'disabled' | 'onChange'
> & {
  /** Value identifying this radio inside its group. */
  value: string;
  /** Main text (or node) shown next to the dot. */
  label?: ReactNode;
  /** Secondary text shown under the label. */
  description?: ReactNode;
  /** Group name. Ignored inside a {@link RadioGroup}. */
  name?: string;
  /** Controlled checked state when used outside a group. */
  checked?: boolean;
  /** Called with `value` when the radio is selected. */
  onChange?: (value: string) => void;
  /**
   * Disables interaction. Inside a group, either the group or the radio
   * disables it (matches `ToggleGroup`, unlike the web SDK where
   * `disabled={false}` on the group re-enables a disabled radio).
   */
  disabled?: boolean;
  /** Style of the outer row (replaces `wrapperClassName`). */
  style?: StyleProp<ViewStyle>;
};

/**
 * Single radio button. Inside a {@link RadioGroup}, checked/onChange are
 * managed by the group; outside, it is driven by `checked`. Exposes
 * `role="radio"` with `aria-checked` for native screen readers and web ARIA.
 * Like a native `<input type="radio">`, activating an already-checked radio
 * does not notify again. On web, Space selects it like the native `<input>` (see `spaceKeyProps`);
 * arrow-key navigation between the radios of a group (roving tabindex) is not
 * implemented, so each radio is its own Tab stop.
 *
 * @param props - {@link RadioProps}.
 * @returns The radio row.
 */
export function Radio({
  value,
  label,
  description,
  checked,
  onChange,
  disabled,
  style,
  accessibilityLabel,
  accessibilityHint,
  name: _name,
  onKeyDown,
  ...rest
}: RadioProps) {
  const styles = useStyles(createStyles);
  const group = useContext(RadioGroupContext);
  const isDisabled = Boolean(group?.disabled || disabled);
  const isChecked = group ? group.value === value : Boolean(checked);

  function handlePress(): void {
    if (isChecked) {
      return;
    }
    group?.onChange(value);
    onChange?.(value);
  }

  return (
    <Pressable
      accessibilityRole="radio"
      {...choiceA11yProps(
        { label, description, accessibilityLabel, accessibilityHint },
        Platform.OS
      )}
      aria-checked={isChecked}
      aria-disabled={isDisabled}
      disabled={isDisabled}
      onPress={handlePress}
      {...spaceKeyProps(handlePress, isDisabled, onKeyDown)}
      style={[styles.wrapper, isDisabled && styles.disabled, style]}
      {...rest}>
      <View style={[styles.circle, isChecked && styles.circleChecked]}>
        {isChecked ? <View testID="radio-dot" style={styles.dot} /> : null}
      </View>
      <ChoiceLabel label={label} description={description} />
    </Pressable>
  );
}
