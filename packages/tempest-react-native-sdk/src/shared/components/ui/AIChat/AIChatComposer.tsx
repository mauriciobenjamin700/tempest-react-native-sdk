import type { ReactNode, Ref } from 'react';
import { Platform, TextInput, type TextInputProps, View } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';
import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { Button } from '../Button';
import { useComposerDraft, type ComposerDraftHandle } from '../Chat/useComposerDraft';
import { useAIChatStrings } from './aiChatTurns';
import { createStyles } from './styles.module';

/** Imperative handle: `focus()`, `setValue()`, `getValue()`. Same as the web SDK. */
export type AIChatComposerHandle = ComposerDraftHandle;

/** Props for {@link AIChatComposer}. Same API as the web SDK. */
export type AIChatComposerProps = Omit<TextInputProps, 'value' | 'defaultValue' | 'multiline'> & {
  /** Called with the trimmed prompt. The field clears only when this does not throw. */
  onSend: (text: string) => void | Promise<void>;
  /** Aborts the turn in flight; with `generating`, the send button becomes stop. */
  onStop?: () => void;
  /** A turn is being generated. Replaces send with stop and refuses to send. */
  generating?: boolean;
  /** Language of the labels (`tempest.aiChat.*`). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Before the send button — an attach control, a model picker. */
  actions?: ReactNode;
  /** Under the field — a token count, the model name, a disclaimer. */
  footer?: ReactNode;
  /** Largest height the field grows to, in lines. Default 8. */
  maxRows?: number;
  /** Called when `onSend` rejects. The draft is kept either way. */
  onError?: (error: unknown) => void;
  disabled?: boolean;
  ref?: Ref<AIChatComposerHandle>;
};

/**
 * The prompt field of a conversation with a model, turning into a stop button
 * while a turn streams. Uncontrolled; drive it through `ref`.
 *
 * Divergence: `Enter` sends, `Shift+Enter` breaks the line and `Escape` stops
 * only on web; on Android and iOS the buttons do it.
 */
export function AIChatComposer({
  onSend,
  onStop,
  generating = false,
  locale,
  actions,
  footer,
  maxRows = 8,
  onError,
  disabled = false,
  placeholder,
  onChangeText,
  onKeyPress,
  style,
  ref,
  ...rest
}: AIChatComposerProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const strings = useAIChatStrings(locale);
  const showStop = generating && onStop !== undefined;
  const { input, value, setValue, busy, submit, onWebKeyPress } = useComposerDraft({
    ref,
    onSend,
    onError,
    blocked: disabled || generating,
    onEscape: showStop ? onStop : undefined,
  });

  return (
    <View style={styles.composer}>
      <View style={styles.composerBox}>
        <TextInput
          {...rest}
          ref={input}
          multiline
          value={value}
          editable={!disabled}
          placeholder={placeholder ?? strings.placeholder}
          placeholderTextColor={theme.colors.textMuted}
          accessibilityLabel={rest.accessibilityLabel ?? placeholder ?? strings.placeholder}
          style={[styles.field, { maxHeight: theme.typography.default.lineHeight * maxRows + theme.spacing.lg }, style]}
          onChangeText={(text) => {
            setValue(text);
            onChangeText?.(text);
          }}
          onKeyPress={(event) => {
            onKeyPress?.(event);
            if (Platform.OS === 'web') onWebKeyPress(event);
          }}
        />
        <View style={styles.composerActions}>
          {renderTextChildren(actions, styles.meta)}
          {showStop ? (
            <Button label={strings.stop} size="sm" variant="secondary" onPress={onStop} />
          ) : (
            <Button
              label={strings.send}
              size="sm"
              disabled={disabled || busy || generating || value.trim() === ''}
              onPress={() => void submit()}
            />
          )}
        </View>
      </View>
      {footer ? renderTextChildren(footer, styles.meta) : null}
    </View>
  );
}
