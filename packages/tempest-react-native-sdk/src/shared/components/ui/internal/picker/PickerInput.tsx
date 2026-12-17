import type { ComponentRef, Ref } from 'react';
import {
  type StyleProp,
  TextInput,
  type TextInputKeyPressEvent,
  type TextStyle,
} from 'react-native';

import { useStyles } from '../../../../hooks/useStyles';
import { useTheme } from '../../../../hooks/useTheme';

import type { PickerOption } from './foldText';
import { createPickerStyles } from './styles.module';
import type { PickerState } from './usePickerState';
import { type WebAriaProps, webAriaProps } from './webAria';
import { isComposingKey, swallowEscapeKeyUp } from './webKeys';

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
 * `preventDefault` on the handled ones.
 *
 * - **Web field (`combobox`):** Enter is always `preventDefault`-ed, handled
 *   or not, like the web SDK, so react-native-web neither submits nor blurs
 *   the single-line input. Focus opens the list and blur schedules its close.
 * - **Native sheet (`searchbox`):** Return picks the active option through
 *   `onSubmitEditing` with `submitBehavior="submit"`, which keeps the keyboard
 *   up. `onKeyPress` is not used for Enter there: Android soft keyboards
 *   rarely report it and iOS would report it on top of the submit.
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
    if (isComposingKey(event)) {
      return;
    }
    const { key } = event.nativeEvent;
    if (!inField && key === 'Enter') {
      return;
    }
    onKey?.(key);
    const handled = key !== 'Home' && key !== 'End' && picker.handleKey(key);
    if (inField && key === 'Escape' && handled) {
      swallowEscapeKeyUp();
      event.stopPropagation?.();
    }
    if (handled || (inField && key === 'Enter')) {
      event.preventDefault();
    }
  }

  function handleSubmit(): void {
    picker.handleKey('Enter');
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
      onSubmitEditing={inField ? undefined : handleSubmit}
      submitBehavior={inField ? undefined : 'submit'}
      onFocus={inField ? () => picker.openList() : undefined}
      onBlur={inField ? picker.scheduleClose : undefined}
      style={[styles.input, style]}
      {...webAriaProps({ 'aria-disabled': disabled || undefined })}
      {...webAria}
    />
  );
}
