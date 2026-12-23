import type { ComponentRef, ReactNode, Ref } from 'react';
import {
  type StyleProp,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { LABEL_MESSAGES } from '../../../../services/i18n/messages/label';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

/** Color tone of the {@link Label} text. `error` is forced when `error` is set. */
export type LabelTone = 'default' | 'muted' | 'error';

/**
 * Props for {@link Label}.
 *
 * Same names as the web SDK `LabelProps` (`required`, `children`, `ref`),
 * plus native helper/error text. `hint` is the original native name and keeps
 * working as a deprecated alias of `helperText`; when both are set
 * `helperText` wins. React Native has no `htmlFor`: link the label to a field
 * with `nativeID` + the field's `accessibilityLabelledBy`.
 */
export type LabelProps = {
  /** Label text. */
  children: ReactNode;
  /** Appends a danger-colored asterisk marking the field as required. */
  required?: boolean;
  /**
   * Accessible name of the required asterisk. Default: `tempest.label.required`
   * (`"obrigatório"` / `"required"`). Native addition: the web SDK hides the
   * asterisk from assistive tech instead.
   */
  requiredLabel?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Dims the label and exposes `accessibilityState.disabled`. */
  disabled?: boolean;
  /** Text color tone. Default `'default'`. */
  tone?: LabelTone;
  /** Helper text below the label — replaced by `error` when set. */
  helperText?: string;
  /** @deprecated Use `helperText` (web SDK name). */
  hint?: string;
  /** Error message. Forces the `error` tone and replaces the helper text. */
  error?: string;
  /** Style of the outer container. */
  style?: StyleProp<ViewStyle>;
  /** Style of the label text. */
  textStyle?: StyleProp<TextStyle>;
  /** Native id of the label text, for `accessibilityLabelledBy`. */
  nativeID?: string;
  /** Test id of the outer container. */
  testID?: string;
  /** Ref to the outer `View` (web `forwardRef` to `<label>`). */
  ref?: Ref<ComponentRef<typeof View>>;
};

/**
 * Form field label with optional required marker and helper/error text.
 *
 * @example
 * <Label required helperText="Use seu e-mail corporativo">E-mail</Label>
 */
export function Label({
  children,
  required = false,
  requiredLabel,
  locale,
  disabled = false,
  tone = 'default',
  helperText,
  hint,
  error,
  style,
  textStyle,
  nativeID,
  testID,
  ref,
}: LabelProps) {
  const styles = useStyles(createStyles);
  const effectiveTone: LabelTone = error ? 'error' : tone;
  const helper = helperText ?? hint;
  const text = useTempestText(LABEL_MESSAGES, locale);

  return (
    <View
      ref={ref}
      testID={testID}
      accessibilityState={{ disabled }}
      style={[styles.container, disabled && styles.disabled, style]}>
      <View style={styles.row}>
        <ThemedText
          nativeID={nativeID}
          type="smallBold"
          style={[styles[`tone_${effectiveTone}`], textStyle]}>
          {children}
        </ThemedText>
        {required ? (
          <ThemedText
            type="smallBold"
            style={styles.required}
            accessibilityLabel={requiredLabel ?? text.t('tempest.label.required')}>
            *
          </ThemedText>
        ) : null}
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
