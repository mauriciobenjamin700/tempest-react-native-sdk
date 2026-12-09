import { type ReactNode, useMemo, useState } from 'react';
import {
  type StyleProp,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/shared/components/ThemedText';
import { useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

export type InputProps = TextInputProps & {
  label?: string;
  error?: string;
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
};

export function Input({
  label,
  error,
  leftSlot,
  rightSlot,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...textInputProps
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <ThemedText type="smallBold" themeColor="textSecondary" style={styles.label}>
          {label}
        </ThemedText>
      ) : null}

      <View
        style={[
          styles.fieldContainer,
          isFocused && styles.fieldFocused,
          Boolean(error) && styles.fieldError,
        ]}>
        {leftSlot}
        <TextInput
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
      ) : null}
    </View>
  );
}
