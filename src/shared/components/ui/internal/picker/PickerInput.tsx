import type { ComponentRef, Ref } from 'react';
import {
  type StyleProp,
  TextInput,
  type TextInputKeyPressEvent,
  type TextStyle,
} from 'react-native';

import { useStyles, useTheme } from '@/shared/hooks';

import type { PickerOption } from './foldText';
import { createPickerStyles } from './styles.module';
import type { PickerState } from './usePickerState';
import type { WebAriaProps } from './webAria';

/** Props of {@link PickerInput}. */
export type PickerInputProps = {
  ref?: Ref<ComponentRef<typeof TextInput>>;
  /** `combobox` in the web field, `searchbox` in the native sheet. */
  role: 'combobox' | 'searchbox';
  /** The parts of the picker state the input drives. */
  picker: Pick<
    PickerState<PickerOption>,
    'open' | 'query' | 'setQuery' | 'handleKey' | 'openList' | 'scheduleClose'
  >;
  /** Shown text; defaults to the picker query. */
  value?: string;
  placeholder?: string;
  accessibilityLabel?: string;
  nativeID?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Runs for every key before the picker keyboard model (e.g. Backspace). */
  onKey?: (key: string) => void;
  webAria?: WebAriaProps;
  style?: StyleProp<TextStyle>;
};

/**
 * The text field of `Combobox` and `MultiSelect`: typing filters the list
 * (`picker.setQuery`) and keys go through the picker keyboard model, with
 * `preventDefault` on the handled ones so Enter neither submits nor blurs.
 * On web focus opens the list and blur schedules its close.
 *
 * @param props - {@link PickerInputProps}.
 * @returns The input.
 */
export function PickerInput({
  ref,
  role,
  picker,
  value,
  placeholder,
  accessibilityLabel,
  nativeID,
  disabled = false,
  autoFocus,
  onKey,
  webAria,
  style,
}: PickerInputProps) {
  const theme = useTheme();
  const styles = useStyles(createPickerStyles);
  const inField = role === 'combobox';

  function handleKeyPress(event: TextInputKeyPressEvent): void {
    const { key } = event.nativeEvent;
    onKey?.(key);
    if (picker.handleKey(key)) {
      event.preventDefault();
    }
  }

  return (
    <TextInput
      ref={ref}
      role={role}
      nativeID={nativeID}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, expanded: inField ? picker.open : undefined }}
      aria-expanded={inField ? picker.open : undefined}
      editable={!disabled}
      autoFocus={autoFocus}
      autoCorrect={false}
      autoCapitalize="none"
      value={value ?? picker.query}
      placeholder={placeholder}
      placeholderTextColor={theme.colors.textMuted}
      onChangeText={picker.setQuery}
      onKeyPress={handleKeyPress}
      onFocus={inField ? () => picker.openList() : undefined}
      onBlur={inField ? picker.scheduleClose : undefined}
      style={[styles.input, style]}
      {...webAria}
    />
  );
}
