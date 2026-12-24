import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { Label } from '../Label';
import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';
import type { InputProps } from './types';

export type { InputProps, InputSize } from './types';

/**
 * Labelled single-line text input with helper/error text and optional
 * adornment icons. Works controlled (`value` + `onChangeText`) or
 * uncontrolled (`defaultValue`), exactly like the underlying `TextInput`.
 *
 * Accessibility: the field is named by `label` and hinted by `error` (else
 * the helper text), as `Textarea` and `PasswordInput` do; explicit
 * `accessibilityLabel` / `accessibilityHint` win.
 *
 * @example
 * <Input label="E-mail" helperText="Use seu e-mail corporativo" size="lg" />
 */
export function Input({
  label,
  helperText,
  hint,
  error,
  required = false,
  leftIcon,
  rightIcon,
  leftSlot,
  rightSlot,
  size = 'md',
  containerStyle,
  style,
  disabled = false,
  editable = true,
  accessibilityLabel,
  accessibilityHint,
  onFocus,
  onBlur,
  ref,
  ...textInputProps
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const isDisabled = disabled || editable === false;
  const helper = helperText ?? hint;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <Label
          required={required}
          disabled={isDisabled}
          tone={error ? 'error' : 'muted'}
          style={styles.label}>
          {label}
        </Label>
      ) : null}

      <View
        style={[
          styles.fieldContainer,
          styles[`field_${size}`],
          isFocused && styles.fieldFocused,
          Boolean(error) && styles.fieldError,
          isDisabled && styles.fieldDisabled,
        ]}>
        {leftIcon ?? leftSlot}
        <TextInput
          ref={ref}
          editable={!isDisabled}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={accessibilityHint ?? (error || helper)}
          accessibilityState={{ disabled: isDisabled }}
          placeholderTextColor={theme.colors.textMuted}
          style={[styles.input, styles[`input_${size}`], style]}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          {...textInputProps}
        />
        {rightIcon ?? rightSlot}
      </View>

      {error ? (
        <ThemedText type="caption" style={styles.errorText}>
          {error}
        </ThemedText>
      ) : helper ? (
        <ThemedText type="caption" style={styles.hintText}>
          {helper}
        </ThemedText>
      ) : null}
    </View>
  );
}
