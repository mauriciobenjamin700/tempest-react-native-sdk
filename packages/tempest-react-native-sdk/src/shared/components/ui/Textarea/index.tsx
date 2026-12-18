import { type ComponentRef, type Ref, useState } from 'react';
import {
  type StyleProp,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { ErrorText } from '../ErrorText';
import { Label } from '../Label';
import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

/**
 * Props for {@link Textarea}.
 *
 * Same API as the web SDK `TextareaProps` (`label`, `helperText`, `error`,
 * `required`, `rows`), with these platform divergences:
 * - `wrapperClassName` → `containerStyle`; `className` → `style`.
 * - `onChange(event)` → `onChangeText(value)` (the `TextInput` contract);
 *   `disabled` is also accepted and maps to `editable={false}`.
 * - `rows` sets `numberOfLines` and the minimum height of the field.
 * - `ref` (a React 19 prop) targets the inner `TextInput`, like the web
 *   `forwardRef` to `<textarea>`, so `ref.current.focus()` works.
 * - React Native has no `aria-invalid`: the error is read via
 *   `accessibilityHint` and shown by {@link ErrorText} (`role="alert"`).
 */
export type TextareaProps = Omit<TextInputProps, 'multiline'> & {
  /** Label rendered above the field. */
  label?: string;
  /** Helper text below the field — replaced by `error` when set. */
  helperText?: string;
  /** Error message. Turns the border red and marks the field invalid. */
  error?: string;
  /** Appends a required asterisk to the label. */
  required?: boolean;
  /** Disables the field (alias of `editable={false}`). */
  disabled?: boolean;
  /** Visible lines of text. Default `3`. */
  rows?: number;
  /** Style of the outer wrapper (web `wrapperClassName`). */
  containerStyle?: StyleProp<ViewStyle>;
  /** Ref to the inner `TextInput`. */
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

/**
 * Multi-line text input. Mirrors the {@link Input} API for label/helper/error.
 *
 * Works controlled (`value` + `onChangeText`) or uncontrolled (`defaultValue`),
 * exactly like the underlying `TextInput`.
 *
 * @example
 * <Textarea label="Observações" rows={4} helperText="Opcional" />
 */
export function Textarea({
  label,
  helperText,
  error,
  required = false,
  disabled = false,
  rows = 3,
  containerStyle,
  style,
  editable = true,
  onFocus,
  onBlur,
  accessibilityLabel,
  ref,
  ...textInputProps
}: TextareaProps) {
  const [isFocused, setIsFocused] = useState(false);
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const isDisabled = disabled || editable === false;
  const lineHeight = theme.typography.small.lineHeight;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <Label
          required={required}
          disabled={isDisabled}
          tone={error ? 'error' : 'muted'}>
          {label}
        </Label>
      ) : null}
      <TextInput
        ref={ref}
        multiline
        numberOfLines={rows}
        textAlignVertical="top"
        editable={!isDisabled}
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={error || helperText}
        accessibilityState={{ disabled: isDisabled }}
        placeholderTextColor={theme.colors.textMuted}
        style={[
          styles.field,
          { minHeight: rows * lineHeight + theme.spacing.md * 2 },
          isFocused && styles.fieldFocused,
          Boolean(error) && styles.fieldError,
          isDisabled && styles.fieldDisabled,
          style,
        ]}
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
      {error ? (
        <ErrorText>{error}</ErrorText>
      ) : helperText ? (
        <ThemedText type="caption" style={styles.helper}>
          {helperText}
        </ThemedText>
      ) : null}
    </View>
  );
}
