import { type ComponentRef, type ReactNode, type Ref, useState } from 'react';
import {
  type StyleProp,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { Label } from '../Label';
import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

/** Visual size of {@link Input} — drives height, padding and font size. */
export type InputSize = 'sm' | 'md' | 'lg';

/**
 * Props for {@link Input}.
 *
 * Same names as the web SDK `InputProps` (`label`, `helperText`, `error`,
 * `required`, `leftIcon`, `rightIcon`, `size`, `ref`), with these platform
 * divergences:
 * - `wrapperClassName` → `containerStyle`; `className` → `style`.
 * - `onChange(event)` → `onChangeText(value)` (the `TextInput` contract).
 * - `ref` (a React 19 prop) targets the inner `TextInput`, like the web
 *   `forwardRef` to `<input>`, so `ref.current.focus()` works.
 *
 * `hint`, `leftSlot` and `rightSlot` are the original native names and keep
 * working as deprecated aliases; when both names are set the web name wins.
 */
export type InputProps = TextInputProps & {
  /** Label rendered above the field. */
  label?: string;
  /** Helper text below the field — replaced by `error` when set. */
  helperText?: string;
  /** @deprecated Use `helperText` (web SDK name). */
  hint?: string;
  /** Error message. Turns the border red and replaces the helper text. */
  error?: string;
  /** Appends a required asterisk to the label. */
  required?: boolean;
  /** Adornment rendered before the text, inside the field border. */
  leftIcon?: ReactNode;
  /** Adornment rendered after the text, inside the field border. */
  rightIcon?: ReactNode;
  /** @deprecated Use `leftIcon` (web SDK name). */
  leftSlot?: ReactNode;
  /** @deprecated Use `rightIcon` (web SDK name). */
  rightSlot?: ReactNode;
  /** Visual size. Default `'md'`. */
  size?: InputSize;
  /** Style of the outer wrapper (web `wrapperClassName`). */
  containerStyle?: StyleProp<ViewStyle>;
  /** Ref to the inner `TextInput`. */
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

/**
 * Labelled single-line text input with helper/error text and optional
 * adornment icons. Works controlled (`value` + `onChangeText`) or
 * uncontrolled (`defaultValue`), exactly like the underlying `TextInput`.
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
  editable = true,
  onFocus,
  onBlur,
  ref,
  ...textInputProps
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const isDisabled = editable === false;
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
          editable={editable}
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
