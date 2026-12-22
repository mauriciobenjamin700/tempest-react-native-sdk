import { useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { PASSWORD_INPUT_MESSAGES } from '../../../../services/i18n/messages/passwordInput';
import { useTempestText } from '../../../../services/i18n/useTempestText';

import { ErrorText } from '../ErrorText';
import { Label } from '../Label';
import { ThemedText } from '../ThemedText';
import { StrengthMeter } from './StrengthMeter';
import { estimatePasswordStrength } from './strength';
import { createStyles } from './styles.module';
import { toggleA11yProps } from './toggleA11y';
import type { PasswordInputProps } from './types';
import { VisibilityIcon } from './VisibilityIcon';

export { estimatePasswordStrength, type PasswordStrength } from './strength';
export type { PasswordInputProps } from './types';

/**
 * Password field with a show/hide toggle and optional strength meter.
 *
 * Controlled (`value` + `onChangeText`) or uncontrolled (`defaultValue`); in
 * uncontrolled mode the typed text is tracked so the strength meter follows it.
 *
 * @example
 * <PasswordInput label="Senha" showStrength autoComplete="new-password" />
 */
export function PasswordInput({
  label,
  helperText,
  error,
  required = false,
  disabled = false,
  size = 'md',
  showStrength = false,
  strength,
  strengthLabels,
  toggleLabels,
  locale,
  containerStyle,
  style,
  value,
  defaultValue,
  editable = true,
  onChangeText,
  onFocus,
  onBlur,
  accessibilityLabel,
  accessibilityHint,
  placeholderTextColor,
  autoCapitalize = 'none',
  autoCorrect = false,
  spellCheck = false,
  ref,
  ...textInputProps
}: PasswordInputProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const [revealed, setRevealed] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [internal, setInternal] = useState(defaultValue ?? '');
  const isDisabled = disabled || editable === false;
  const current = value ?? internal;
  const computedStrength = strength ?? estimatePasswordStrength(current);
  const text = useTempestText(PASSWORD_INPUT_MESSAGES, locale);
  const toggleLabel = revealed
    ? (toggleLabels?.hide ?? text.t('tempest.password.hide'))
    : (toggleLabels?.show ?? text.t('tempest.password.show'));
  const strengthLabel =
    strengthLabels?.[computedStrength] ?? text.t(`tempest.password.strength${computedStrength}`);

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
      <View
        style={[
          styles.field,
          styles[`size_${size}`],
          isFocused && styles.fieldFocused,
          Boolean(error) && styles.fieldError,
          isDisabled && styles.fieldDisabled,
        ]}>
        <TextInput
          {...textInputProps}
          ref={ref}
          value={value}
          defaultValue={defaultValue}
          secureTextEntry={!revealed}
          editable={!isDisabled}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          spellCheck={spellCheck}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={accessibilityHint ?? (error || helperText)}
          accessibilityState={{ disabled: isDisabled }}
          placeholderTextColor={placeholderTextColor ?? theme.colors.textMuted}
          style={[styles.input, styles[`text_${size}`], style]}
          onChangeText={(text) => {
            setInternal(text);
            onChangeText?.(text);
          }}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
        />
        <Pressable
          {...toggleA11yProps(revealed, isDisabled, Platform.OS)}
          accessibilityLabel={toggleLabel}
          disabled={isDisabled}
          hitSlop={8}
          onPress={() => setRevealed((on) => !on)}
          style={({ pressed }) => [
            styles.toggle,
            pressed && styles.togglePressed,
          ]}>
          <VisibilityIcon
            revealed={revealed}
            color={theme.colors.textSecondary}
          />
        </Pressable>
      </View>
      {showStrength ? (
        <StrengthMeter strength={computedStrength} label={strengthLabel} />
      ) : null}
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
