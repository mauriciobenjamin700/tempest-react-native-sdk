import type { ReactNode, Ref } from 'react';
import { Platform, TextInput, type TextInputProps, View } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';
import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { Button } from '../Button';
import { useChatStrings } from './chatGroups';
import { createStyles } from './styles.module';
import { useComposerDraft, type ComposerDraftHandle } from './useComposerDraft';

/**
 * Imperative handle: focus the field or replace the draft (e.g. after a
 * retry). Also exposes `getValue`, which the web `ChatComposerHandle` lacks.
 */
export type ChatComposerHandle = ComposerDraftHandle;

/** Props for {@link ChatComposer}. Same API as the web SDK. */
export type ChatComposerProps = Omit<TextInputProps, 'value' | 'defaultValue' | 'multiline'> & {
  /** Called with the trimmed text. The field clears only when this does not throw. */
  onSend: (text: string) => void | Promise<void>;
  /** Language of the labels (`tempest.chat.*`). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Rendered before the send button — an attach button, an emoji picker. */
  actions?: ReactNode;
  /** Largest height the field grows to, in lines. Default 6. */
  maxRows?: number;
  /** Send label. Default: `tempest.chat.send`. */
  sendLabel?: string;
  /** Called when `onSend` rejects. The draft is kept either way. */
  onError?: (error: unknown) => void;
  /** Disables the field and the send button. */
  disabled?: boolean;
  ref?: Ref<ChatComposerHandle>;
};

/**
 * The message field of a thread: a multiline input that grows up to
 * `maxRows`, with a send button. Uncontrolled on purpose (a draft changes on
 * every keystroke); read it through `onChangeText` or drive it through `ref`.
 *
 * Divergence: `Enter` sends and `Shift+Enter` breaks the line only on web; on
 * Android and iOS the return key inserts a newline and the button sends.
 */
export function ChatComposer({
  onSend,
  locale,
  actions,
  maxRows = 6,
  sendLabel,
  onError,
  disabled = false,
  placeholder,
  onChangeText,
  onKeyPress,
  style,
  ref,
  ...rest
}: ChatComposerProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const strings = useChatStrings(locale);
  const { input, value, setValue, busy, submit, onWebKeyPress } = useComposerDraft({ ref, onSend, onError, blocked: disabled });
  const lineHeight = theme.typography.default.lineHeight;

  return (
    <View style={styles.composer}>
      <TextInput
        {...rest}
        ref={input}
        multiline
        value={value}
        editable={!disabled}
        placeholder={placeholder ?? strings.placeholder}
        placeholderTextColor={theme.colors.textMuted}
        accessibilityLabel={rest.accessibilityLabel ?? placeholder ?? strings.placeholder}
        style={[styles.field, { maxHeight: lineHeight * maxRows + theme.spacing.lg }, style]}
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
        {renderTextChildren(actions, styles.metaText)}
        <Button
          label={sendLabel ?? strings.send}
          size="sm"
          disabled={disabled || busy || value.trim() === ''}
          onPress={() => void submit()}
        />
      </View>
    </View>
  );
}
