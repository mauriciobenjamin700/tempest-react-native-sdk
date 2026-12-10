import { type ReactNode, useState } from 'react';
import {
  type StyleProp,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles, useTheme } from '@/shared/hooks';

import { Label } from '../Label';
import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

export type InputProps = TextInputProps & {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
};

export function Input({
  label,
  hint,
  error,
  required = false,
  leftSlot,
  rightSlot,
  containerStyle,
  style,
  editable = true,
  onFocus,
  onBlur,
  ...textInputProps
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const isDisabled = editable === false;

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
          isFocused && styles.fieldFocused,
          Boolean(error) && styles.fieldError,
          isDisabled && styles.fieldDisabled,
        ]}>
        {leftSlot}
        <TextInput
          editable={editable}
          placeholderTextColor={theme.colors.textMuted}
          style={[styles.input, style]}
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
        {rightSlot}
      </View>

      {error ? (
        <ThemedText type="caption" style={styles.errorText}>
          {error}
        </ThemedText>
      ) : hint ? (
        <ThemedText type="caption" style={styles.hintText}>
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}
