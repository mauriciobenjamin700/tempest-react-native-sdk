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
 * Props of {@link Switch}. Mirrors the web SDK `SwitchProps`.
 *
 * Platform divergences: `onChange` receives the next `checked` boolean instead
 * of a DOM `ChangeEvent`; `className` / `wrapperClassName` become `style`;
 * native `<input>` attributes (`name`, `value`, `ref`) are not available.
 */
export type SwitchProps = Omit<
  PressableProps,
  'style' | 'children' | 'onPress' | 'disabled' | 'onChange'
> & {
  /** Text (or node) shown next to the track. */
  label?: ReactNode;
  /** Controlled on/off state. */
  checked?: boolean;
  /** Initial state for the uncontrolled mode. Default `false`. */
  defaultChecked?: boolean;
  /** Called with the next state when the user flips the switch. */
  onChange?: (checked: boolean) => void;
  /** Disables interaction and dims the control. */
  disabled?: boolean;
  /** Style of the outer row (replaces `wrapperClassName`). */
  style?: StyleProp<ViewStyle>;
};

/**
 * Toggle switch with the web SDK track/thumb look, drawn with plain views so
 * it renders identically on Android, iOS and web (the platform `Switch` has a
 * different look on each). Exposes `role="switch"` with `aria-checked`; on
 * web, Space flips it like the native `<input>` (see `spaceKeyProps`).
 *
 * @param props - {@link SwitchProps}.
 * @returns The switch row.
 */
export function Switch({
  label,
  checked,
  defaultChecked = false,
  onChange,
  disabled = false,
  style,
  accessibilityLabel,
  accessibilityHint,
  onKeyDown,
  ...rest
}: SwitchProps) {
  const styles = useStyles(createStyles);
  const [isOn, setOn] = useControllableState(checked, defaultChecked, onChange);
  const flip = (): void => setOn(!isOn);

  return (
    <Pressable
      accessibilityRole="switch"
      {...choiceA11yProps(
        { label, accessibilityLabel, accessibilityHint },
        Platform.OS
      )}
      aria-checked={isOn}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={flip}
      {...spaceKeyProps(flip, disabled, onKeyDown)}
      style={[styles.wrapper, disabled && styles.disabled, style]}
      {...rest}>
      <View style={[styles.track, isOn && styles.trackOn]}>
        <View style={[styles.thumb, isOn && styles.thumbOn]} />
      </View>
      <ChoiceLabel label={label} />
    </Pressable>
  );
}
