import * as Clipboard from 'expo-clipboard';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import type { AIChatMessage, AIChatStrings, AIChatVote } from './aiChatTurns';
import { createStyles } from './styles.module';

function ActionButton({
  label,
  glyph,
  selected,
  onPress,
}: {
  label: string;
  glyph: string;
  selected?: boolean;
  onPress: () => void;
}) {
  const styles = useStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.action, selected && styles.actionActive, pressed && styles.actionPressed]}>
      <Text style={styles.actionGlyph}>{glyph}</Text>
    </Pressable>
  );
}

/** How long the copy button shows "copied", in ms. Same as the web SDK's `CopyButton`. */
const AI_CHAT_COPIED_RESET_MS = 2000;

/**
 * Action row of a finished turn: copy (expo-clipboard), edit on user turns,
 * regenerate and thumbs up/down on assistant turns.
 *
 * The "copied" state resets after {@link AI_CHAT_COPIED_RESET_MS}, like the web
 * `CopyButton`; a clipboard failure is swallowed and leaves the button as is.
 */
export function AIChatTurnActions({
  message,
  strings,
  canRegenerate,
  onRegenerate,
  onFeedback,
  onEdit,
  vote,
}: {
  message: AIChatMessage;
  strings: AIChatStrings;
  canRegenerate: boolean;
  onRegenerate?: (message: AIChatMessage) => void;
  onFeedback?: (message: AIChatMessage, vote: AIChatVote) => void;
  onEdit?: () => void;
  vote?: AIChatVote;
}) {
  const styles = useStyles(createStyles);
  const [localVote, setLocalVote] = useState<AIChatVote | null>(null);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentVote = vote ?? localVote;
  const isUser = message.role === 'user';

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    []
  );

  const copy = (): void => {
    Clipboard.setStringAsync(message.content)
      .then(() => {
        setCopied(true);
        if (timer.current !== null) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), AI_CHAT_COPIED_RESET_MS);
      })
      .catch(() => undefined);
  };

  const rate = (next: AIChatVote): void => {
    if (currentVote === next) return;
    setLocalVote(next);
    onFeedback?.(message, next);
  };

  return (
    <View style={styles.actions} role="group" accessibilityLabel={strings.turnActions}>
      <ActionButton
        label={copied ? strings.copied : strings.copy}
        glyph={copied ? '✓' : '⧉'}
        onPress={copy}
      />
      {isUser && onEdit ? <ActionButton label={strings.edit} glyph="✎" onPress={onEdit} /> : null}
      {!isUser && canRegenerate && onRegenerate ? (
        <ActionButton label={strings.regenerate} glyph="↻" onPress={() => onRegenerate(message)} />
      ) : null}
      {!isUser && onFeedback ? (
        <>
          <ActionButton label={strings.good} glyph="👍" selected={currentVote === 'up'} onPress={() => rate('up')} />
          <ActionButton label={strings.bad} glyph="👎" selected={currentVote === 'down'} onPress={() => rate('down')} />
        </>
      ) : null}
    </View>
  );
}
