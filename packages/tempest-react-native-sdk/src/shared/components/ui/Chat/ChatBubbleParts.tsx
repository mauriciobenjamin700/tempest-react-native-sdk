import { Pressable, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { fillChatText, type ChatMessage, type ChatStrings } from './chatGroups';
import { receiptLabel, type ChatReceiptState } from './chatReceipt';
import { createStyles } from './styles.module';

const RECEIPT_GLYPH: Record<ChatReceiptState, string> = {
  sending: '◌',
  sent: '✓',
  delivered: '✓✓',
  read: '✓✓',
  failed: '!',
};

/**
 * The reply stub above a body, or its blanked form once the target is gone.
 *
 * Without `quote.senderName` the author line (shown and read by screen
 * readers) is the neutral `replyingToMessage` label, never `quote.messageId`,
 * which is an internal id.
 */
export function QuoteStub({
  message,
  strings,
  onQuoteClick,
}: {
  message: ChatMessage;
  strings: ChatStrings;
  onQuoteClick?: (message: ChatMessage) => void;
}) {
  const styles = useStyles(createStyles);
  const quote = message.quote;
  if (!quote) return null;
  const label = quote.revoked
    ? strings.quoteRevoked
    : (quote.excerpt ?? (quote.kind && quote.kind !== 'text' ? strings.quoteKind[quote.kind] : ''));
  const author = quote.senderName ?? strings.replyingToMessage;
  return (
    <Pressable
      disabled={!onQuoteClick}
      accessibilityRole={onQuoteClick ? 'button' : undefined}
      accessibilityLabel={`${author}: ${label}`}
      onPress={() => onQuoteClick?.(message)}
      style={styles.quote}>
      <Text style={styles.quoteAuthor}>{author}</Text>
      <Text style={[styles.quoteText, quote.revoked && styles.mutedText]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

/** The ticks, labelled with the sentence behind them. */
export function Receipt({
  message,
  state,
  strings,
}: {
  message: ChatMessage;
  state: ChatReceiptState;
  strings: ChatStrings;
}) {
  const styles = useStyles(createStyles);
  const label =
    message.receipt && message.receipt.totalRecipients > 0 && state !== 'failed'
      ? receiptLabel(message.receipt, {
          deliveredAll: strings.deliveredAll,
          deliveredSome: (delivered, total) => fillChatText(strings.deliveredSome, { delivered, total }),
          readAll: strings.readAll,
          readSome: (read, total) => fillChatText(strings.readSome, { read, total }),
        })
      : strings[state === 'delivered' ? 'sent' : state];
  return (
    <Text
      accessibilityLabel={label}
      style={[
        styles.metaText,
        styles.ownMetaText,
        state === 'read' && styles.statusRead,
        state === 'failed' && styles.statusFailed,
      ]}>
      {RECEIPT_GLYPH[state]}
    </Text>
  );
}

/** Reaction chips under a bubble; pressable only when `onReact` is given. */
export function Reactions({
  message,
  strings,
  onReact,
}: {
  message: ChatMessage;
  strings: ChatStrings;
  onReact?: (message: ChatMessage, emoji: string) => void;
}) {
  const styles = useStyles(createStyles);
  if (!message.reactions || message.reactions.length === 0) return null;
  return (
    <View style={styles.reactions} accessibilityLabel={strings.reactions}>
      {message.reactions.map((reaction) => (
        <Pressable
          key={reaction.emoji}
          accessibilityRole="button"
          accessibilityLabel={fillChatText(
            reaction.count === 1 ? strings.react_one : strings.react_other,
            { emoji: reaction.emoji, count: reaction.count }
          )}
          accessibilityHint={reaction.names?.join(', ')}
          accessibilityState={{ selected: Boolean(reaction.reacted), disabled: !onReact }}
          disabled={!onReact}
          onPress={() => onReact?.(message, reaction.emoji)}
          style={[styles.reaction, reaction.reacted && styles.reactionMine]}>
          <Text style={styles.reactionText}>{`${reaction.emoji} ${reaction.count}`}</Text>
        </Pressable>
      ))}
    </View>
  );
}
